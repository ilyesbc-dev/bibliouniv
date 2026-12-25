import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { TableSkeleton, ErrorState } from '../../components/States';
import StudentNav from '../../components/StudentNav';

export default function StudentHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    apiRequest('/etudiant/emprunts.php', { params: { type: 'history' }, signal: controller.signal })
      .then((data) => setHistory(data.history || []))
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
        <TableSkeleton rows={5} />
      </div>
    );
  }

  return (
    <div className="container section">
      <div className="page-header flex-between">
        <div>
          <h1>Historique de mes emprunts</h1>
          <p>Liste des ouvrages que vous avez déjà restitués à la bibliothèque.</p>
        </div>
        <Link to="/etudiant/emprunts" className="btn btn-outline">
          Mes emprunts actifs
        </Link>
      </div>

      <StudentNav />

      {error && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Ouvrage</th>
              <th>Catégorie</th>
              <th>Date d&apos;emprunt</th>
              <th>Retour prévu</th>
              <th>Rendu le</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {history.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-muted" style={{ textAlign: 'center', padding: '1.5rem' }}>
                  Aucun emprunt rendu dans votre historique.
                </td>
              </tr>
            ) : (
              history.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Link to={`/catalogue/${item.livre_id}`}><strong>{item.titre}</strong></Link>
                    <div className="text-muted" style={{ fontSize: '0.82rem' }}>{item.auteur}</div>
                  </td>
                  <td>{item.categorie_nom}</td>
                  <td>{item.date_emprunt}</td>
                  <td>{item.date_retour_prevue}</td>
                  <td>{item.date_retour_effective}</td>
                  <td><span className="badge badge-success">Rendu</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
