import React, { useEffect, useState } from 'react';
import { apiRequest, API_BASE_URL } from '../../api/client';
import AdminNav from '../../components/AdminNav';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton, ErrorState } from '../../components/States';

const STATUS_BADGES = {
  en_cours: { label: 'En cours', cls: 'badge-info' },
  en_retard: { label: 'En retard', cls: 'badge-danger' },
  rendu: { label: 'Rendu', cls: 'badge-success' },
};

export default function AdminLoans() {
  const { toast } = useToast();
  const [loans, setLoans] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    apiRequest('/admin/emprunts.php', { params: { statut: filter }, signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setLoans(data.loans || []);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filter, reloadKey]);

  const handleReturn = async (id) => {
    try {
      const res = await apiRequest('/admin/emprunts.php', {
        method: 'POST',
        body: { id, action: 'return' },
      });
      toast.success(res.message);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const exportUrl = `${API_BASE_URL}/admin/export_emprunts.php?statut=${encodeURIComponent(filter)}`;

  return (
    <div className="container section">
      <div className="page-header flex-between">
        <div>
          <h1>Gestion des emprunts</h1>
          <p>Enregistrez les retours, suivez les retards et exportez la liste en CSV.</p>
        </div>
        <div className="table-actions">
          <select className="form-control" style={{ width: 'auto', maxWidth: '100%' }} aria-label="Filtrer les emprunts" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Tous les emprunts</option>
            <option value="en_retard">En retard uniquement</option>
            <option value="en_cours">En cours</option>
            <option value="rendu">Rendus</option>
          </select>
          <a href={exportUrl} className="btn btn-outline" target="_blank" rel="noreferrer">
            Export CSV
          </a>
        </div>
      </div>

      <AdminNav />

      {error && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      {loading ? <TableSkeleton rows={7} /> : (
      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Étudiant</th>
              <th>Livre</th>
              <th>Emprunt</th>
              <th>Retour prévu</th>
              <th>Retour effectif</th>
              <th>Statut</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loans.length === 0 ? (
              <tr><td colSpan={7} className="text-muted" style={{ textAlign: 'center', padding: '24px' }}>Aucun emprunt trouvé.</td></tr>
            ) : (
              loans.map((loan) => {
                const st = STATUS_BADGES[loan.statut] || { label: loan.statut, cls: 'badge-neutral' };
                return (
                  <tr key={loan.id} className={loan.statut === 'en_retard' ? 'row-overdue' : ''}>
                    <td>
                      <strong>{loan.prenom} {loan.nom}</strong>
                      <div className="text-muted" style={{ fontSize: '0.8rem' }}>{loan.matricule}</div>
                    </td>
                    <td>
                      <strong>{loan.livre_titre}</strong>
                      <div className="text-muted" style={{ fontSize: '0.8rem' }}>{loan.livre_auteur}</div>
                    </td>
                    <td>{loan.date_emprunt}</td>
                    <td>
                      {loan.date_retour_prevue}
                      {loan.statut === 'en_retard' && loan.jours_retard > 0 && (
                        <div className="text-danger" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                          +{loan.jours_retard} jour(s)
                        </div>
                      )}
                    </td>
                    <td>{loan.date_retour_effective || '—'}</td>
                    <td><span className={`badge ${st.cls}`}>{st.label}</span></td>
                    <td>
                      {loan.statut !== 'rendu' ? (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleReturn(loan.id)}>
                          Marquer rendu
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
      )}
    </div>
  );
}
