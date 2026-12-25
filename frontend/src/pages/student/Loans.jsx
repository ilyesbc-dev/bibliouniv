import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton, ErrorState } from '../../components/States';
import StudentNav from '../../components/StudentNav';

const RES_STATUS_LABELS = {
  en_attente: { label: 'En attente', cls: 'badge-warning' },
  validee: { label: 'Validée', cls: 'badge-success' },
  refusee: { label: 'Refusée', cls: 'badge-danger' },
  annulee: { label: 'Annulée', cls: 'badge-neutral' },
};

export default function StudentLoans() {
  const { toast } = useToast();
  const [activeLoans, setActiveLoans] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/etudiant/emprunts.php', { params: { type: 'all' } });
      setActiveLoans(data.active_loans || []);
      setReservations(data.reservations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, reloadKey]);

  const handleCancel = async (id) => {
    try {
      const res = await apiRequest('/ajax/cancel_reservation.php', {
        method: 'POST',
        body: { reservation_id: id },
      });
      toast.success(res.message);
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <TableSkeleton rows={6} />
      </div>
    );
  }

  return (
    <div className="container section">
      <div className="page-header flex-between">
        <div>
          <h1>Mes emprunts &amp; réservations</h1>
          <p>Les emprunts en retard sont mis en évidence en rouge.</p>
        </div>
        <Link to="/etudiant/historique" className="btn btn-outline">
          Consulter l&apos;historique
        </Link>
      </div>

      <StudentNav />

      {error && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      <section className="mb-3">
        <h2 className="mb-1">Emprunts actifs ({activeLoans.length})</h2>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Ouvrage</th>
                <th>Catégorie</th>
                <th>Emprunté le</th>
                <th>Retour prévu</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {activeLoans.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-muted" style={{ textAlign: 'center', padding: '1.5rem' }}>
                    Vous n&apos;avez aucun emprunt actif.
                  </td>
                </tr>
              ) : (
                activeLoans.map((loan) => (
                  <tr key={loan.id} className={loan.statut === 'en_retard' ? 'row-overdue' : ''}>
                    <td>
                      <Link to={`/catalogue/${loan.livre_id}`}><strong>{loan.titre}</strong></Link>
                      <div className="text-muted" style={{ fontSize: '0.82rem' }}>{loan.auteur}</div>
                    </td>
                    <td>{loan.categorie_nom}</td>
                    <td>{loan.date_emprunt}</td>
                    <td><strong>{loan.date_retour_prevue}</strong></td>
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
        <h2 className="mb-1">Toutes mes réservations ({reservations.length})</h2>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Ouvrage</th>
                <th>Date de réservation</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reservations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-muted" style={{ textAlign: 'center', padding: '1.5rem' }}>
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
                        <div className="text-muted" style={{ fontSize: '0.82rem' }}>{res.auteur}</div>
                      </td>
                      <td>{res.date_reservation}</td>
                      <td><span className={`badge ${st.cls}`}>{st.label}</span></td>
                      <td>
                        {res.statut === 'en_attente' ? (
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleCancel(res.id)}>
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
