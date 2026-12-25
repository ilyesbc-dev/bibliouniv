import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import AdminNav from '../../components/AdminNav';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton, ErrorState } from '../../components/States';

const STATUS_BADGES = {
  en_attente: { label: 'En attente', cls: 'badge-warning' },
  validee: { label: 'Validée', cls: 'badge-success' },
  refusee: { label: 'Refusée', cls: 'badge-danger' },
  annulee: { label: 'Annulée', cls: 'badge-neutral' },
};

export default function AdminReservations() {
  const { toast } = useToast();
  const [reservations, setReservations] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    apiRequest('/admin/reservations.php', { params: { statut: filter }, signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setReservations(data.reservations || []);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filter, reloadKey]);

  const handleAction = async (id, action) => {
    try {
      const res = await apiRequest('/admin/reservations.php', {
        method: 'POST',
        body: { id, action },
      });
      toast.success(res.message);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="container section">
      <div className="page-header flex-between">
        <div>
          <h1>Gestion des réservations</h1>
          <p>Valider une réservation crée automatiquement un emprunt de 14 jours et décrémente le stock.</p>
        </div>
        <select className="form-control" style={{ width: 'auto', maxWidth: '100%' }} aria-label="Filtrer par statut" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Tous les statuts</option>
          <option value="en_attente">En attente</option>
          <option value="validee">Validées</option>
          <option value="refusee">Refusées</option>
          <option value="annulee">Annulées</option>
        </select>
      </div>

      <AdminNav />

      {error && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      {loading ? <TableSkeleton rows={6} /> : (
      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Étudiant</th>
              <th>Livre</th>
              <th>Dispo</th>
              <th>Date</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {reservations.length === 0 ? (
              <tr><td colSpan={6} className="text-muted" style={{ textAlign: 'center', padding: '24px' }}>Aucune réservation trouvée.</td></tr>
            ) : (
              reservations.map((r) => {
                const st = STATUS_BADGES[r.statut] || { label: r.statut, cls: 'badge-neutral' };
                return (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.prenom} {r.nom}</strong>
                      <div className="text-muted" style={{ fontSize: '0.8rem' }}>{r.matricule} · {r.groupe}</div>
                    </td>
                    <td>
                      <strong>{r.livre_titre}</strong>
                      <div className="text-muted" style={{ fontSize: '0.8rem' }}>{r.livre_auteur}</div>
                    </td>
                    <td>{r.nb_disponibles}</td>
                    <td>{r.date_reservation.slice(0, 10)}</td>
                    <td><span className={`badge ${st.cls}`}>{st.label}</span></td>
                    <td>
                      {r.statut === 'en_attente' ? (
                        <div className="table-actions">
                          <button type="button" className="btn btn-success btn-sm" onClick={() => handleAction(r.id, 'validate')}>
                            Valider
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleAction(r.id, 'refuse')}>
                            Refuser
                          </button>
                        </div>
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
      )}
    </div>
  );
}
