import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton, ErrorState } from '../../components/States';
import StudentNav from '../../components/StudentNav';

const RES_STATUS_LABELS = {
  en_attente: { label: 'En attente', cls: 'badge-warning' },
  validee: { label: 'Validée', cls: 'badge-success' },
  refusee: { label: 'Refusée', cls: 'badge-danger' },
  annulee: { label: 'Annulée', cls: 'badge-neutral' },
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/etudiant/dashboard.php');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, reloadKey]);

  const handleCancelReservation = async (reservationId) => {
    try {
      const res = await apiRequest('/ajax/cancel_reservation.php', {
        method: 'POST',
        body: { reservation_id: reservationId },
      });
      toast.success(res.message);
      loadDashboard();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <TableSkeleton rows={7} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container section">
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      </div>
    );
  }

  const { stats, active_loans: activeLoans, reservations } = data;

  return (
    <div className="container section">
      <div className="page-header flex-between">
        <div>
          <span className="eyebrow">Mon espace étudiant</span>
          <h1>Bienvenue, {user?.prenom} {user?.nom}</h1>
          <p>Matricule : {user?.matricule} · Groupe : {user?.groupe}</p>
        </div>
        <Link to="/catalogue" className="btn btn-primary">
          Réserver un livre
        </Link>
      </div>

      <StudentNav />

      {stats.overdue_loans > 0 && (
        <div className="alert alert-danger">
          <span>
            <strong>Retard à régulariser :</strong> {stats.overdue_loans} emprunt(s) en retard.
            Les nouvelles réservations sont bloquées jusqu&apos;à la restitution de l&apos;ouvrage.
          </span>
        </div>
      )}

      <div className="summary-inline">
        <span><strong>{stats.active_loans}</strong> emprunts actifs</span>
        <span><strong>{stats.pending_reservations}</strong> réservations en attente</span>
        <span><strong>{stats.overdue_loans}</strong> en retard</span>
        <span>Quota utilisé : <strong>{stats.total_active} / {stats.max_active}</strong></span>
      </div>

      <div className="quota-panel" aria-label="Progression du quota d'emprunt">
        <div className="quota-header">
          <span>Utilisation du quota d&apos;emprunts &amp; réservations</span>
          <strong>{stats.total_active} / {stats.max_active}</strong>
        </div>
        <div className="quota-track">
          <div
            className={`quota-fill${stats.total_active >= stats.max_active ? ' is-full' : ''}`}
            style={{
              width: `${Math.min(100, stats.max_active > 0 ? (stats.total_active / stats.max_active) * 100 : 0)}%`,
            }}
          />
        </div>
      </div>

      <section className="mb-3">
        <div className="flex-between mb-1">
          <h2>Mes emprunts en cours</h2>
          <Link to="/etudiant/emprunts" className="btn btn-outline btn-sm">Voir tout</Link>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Livre</th>
                <th>Date d&apos;emprunt</th>
                <th>Retour prévu</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {activeLoans.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-muted" style={{ textAlign: 'center', padding: '24px' }}>
                    Aucun emprunt en cours actuellement.
                  </td>
                </tr>
              ) : (
                activeLoans.map((loan) => (
                  <tr key={loan.id} className={loan.statut === 'en_retard' ? 'row-overdue' : ''}>
                    <td>
                      <Link to={`/catalogue/${loan.livre_id}`}><strong>{loan.titre}</strong></Link>
                      <div className="text-muted" style={{ fontSize: '12px' }}>{loan.auteur}</div>
                    </td>
                    <td>{loan.date_emprunt}</td>
                    <td>{loan.date_retour_prevue}</td>
                    <td>
                      <span className={`badge ${loan.statut === 'en_retard' ? 'badge-danger' : 'badge-info'}`}>
                        {loan.statut === 'en_retard' ? 'En retard' : 'En cours'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-1">Mes réservations récentes</h2>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Livre</th>
                <th>Date de réservation</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reservations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-muted" style={{ textAlign: 'center', padding: '24px' }}>
                    Aucune réservation enregistrée.
                  </td>
                </tr>
              ) : (
                reservations.map((res) => {
                  const st = RES_STATUS_LABELS[res.statut] || { label: res.statut, cls: 'badge-neutral' };
                  return (
                    <tr key={res.id}>
                      <td>
                        <Link to={`/catalogue/${res.livre_id}`}><strong>{res.titre}</strong></Link>
                        <div className="text-muted" style={{ fontSize: '12px' }}>{res.auteur}</div>
                      </td>
                      <td>{res.date_reservation.slice(0, 10)}</td>
                      <td><span className={`badge ${st.cls}`}>{st.label}</span></td>
                      <td>
                        {res.statut === 'en_attente' ? (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleCancelReservation(res.id)}
                          >
                            Annuler
                          </button>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
