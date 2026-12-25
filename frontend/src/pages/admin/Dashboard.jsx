import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Title,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { apiRequest } from '../../api/client';
import AdminNav from '../../components/AdminNav';
import { TableSkeleton, ErrorState } from '../../components/States';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend, Title);

const STATUS_LABELS = {
  en_cours: 'En cours',
  en_retard: 'En retard',
  rendu: 'Rendu',
};

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    apiRequest('/admin/dashboard.php', { signal: controller.signal })
      .then((res) => setData(res))
      .catch((err) => {
        if (err?.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  if (loading) {
    return (
      <div className="container section">
        <TableSkeleton rows={8} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container section">
        <AdminNav />
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      </div>
    );
  }

  const { stats, loans_by_category: byCat, loans_by_status: byStatus, recent_reservations: recentRes, recent_overdue: recentOverdue } = data;

  const barData = {
    labels: byCat.map((item) => item.categorie),
    datasets: [
      {
        label: "Nombre d'emprunts",
        data: byCat.map((item) => Number(item.total)),
        backgroundColor: '#A64D59',
        borderRadius: 2,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: { ticks: { color: '#9299A5' }, grid: { color: 'rgba(146, 153, 165, 0.14)' } },
      y: { beginAtZero: true, ticks: { stepSize: 1, color: '#9299A5' }, grid: { color: 'rgba(146, 153, 165, 0.14)' } },
    },
  };

  const doughnutData = {
    labels: byStatus.map((s) => STATUS_LABELS[s.statut] || s.statut),
    datasets: [
      {
        data: byStatus.map((s) => Number(s.total)),
        backgroundColor: byStatus.map((s) =>
          s.statut === 'en_retard' ? '#9B2C2C' : s.statut === 'en_cours' ? '#A64D59' : '#4A5568'
        ),
        borderColor: '#1A2230',
        borderWidth: 2,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#9299A5', padding: 14 },
      },
    },
  };

  return (
    <div className="container section">
      <div className="page-header">
        <h1>Administration — Tableau de bord</h1>
        <p>Vue d&apos;ensemble de l&apos;activité de la bibliothèque universitaire BiblioUniv.</p>
      </div>

      <AdminNav />

      <dl className="summary-list">
        <div className="summary-item"><dt>Total livres</dt><dd>{stats.total_books}</dd></div>
        <div className="summary-item"><dt>Étudiants inscrits</dt><dd>{stats.total_students}</dd></div>
        <div className="summary-item"><dt>Emprunts actifs</dt><dd>{stats.active_loans}</dd></div>
        <div className="summary-item"><dt>Emprunts en retard</dt><dd>{stats.overdue_loans}</dd></div>
        <div className="summary-item"><dt>Réservations en attente</dt><dd>{stats.pending_reservations}</dd></div>
        <div className="summary-item"><dt>Messages non lus</dt><dd>{stats.unread_messages}</dd></div>
      </dl>

      <div className="charts-grid">
        <div className="card">
          <h3 className="mb-2">Emprunts par catégorie</h3>
          <div className="chart-box">
            <Bar data={barData} options={barOptions} />
          </div>
        </div>

        <div className="card">
          <h3 className="mb-2">Répartition des emprunts</h3>
          <div className="chart-box">
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </div>
        </div>
      </div>

      <div className="contact-grid">
        <div className="card">
          <div className="flex-between mb-2">
            <h3 style={{ margin: 0 }}>Réservations en attente</h3>
            <Link to="/admin/reservations" className="btn btn-outline btn-sm">Gérer</Link>
          </div>
          {recentRes.length === 0 ? (
            <p className="text-muted">Aucune réservation en attente.</p>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Étudiant</th>
                    <th>Livre</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRes.map((r) => (
                    <tr key={r.id}>
                      <td>{r.prenom} {r.nom}</td>
                      <td>{r.livre_titre}</td>
                      <td>{r.date_reservation.slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex-between mb-2">
            <h3 style={{ margin: 0 }}>Emprunts en retard</h3>
            <Link to="/admin/emprunts" className="btn btn-outline btn-sm">Voir tout</Link>
          </div>
          {recentOverdue.length === 0 ? (
            <p className="text-muted">Aucun retard actuellement.</p>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Étudiant</th>
                    <th>Livre</th>
                    <th>Retard</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOverdue.map((o) => (
                    <tr key={o.id} className="row-overdue">
                      <td>{o.prenom} {o.nom}</td>
                      <td>{o.livre_titre}</td>
                      <td><span className="badge badge-danger">{o.jours_retard} j</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
