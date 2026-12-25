import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import AdminNav from '../../components/AdminNav';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton, ErrorState } from '../../components/States';

export default function AdminStudents() {
  const { toast } = useToast();
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/admin/etudiants.php', {
          params: { q: search },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setStudents(data.students || []);
      } catch (err) {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, reloadKey]);

  const toggleActive = async (student) => {
    const nextStatus = student.actif === 1 ? 0 : 1;
    try {
      const res = await apiRequest('/admin/etudiants.php', {
        method: 'POST',
        body: { id: student.id, actif: nextStatus },
      });
      toast.success(res.message);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="container section">
      <div className="page-header">
        <div>
          <span className="eyebrow">Registre des étudiants</span>
          <h1>Gestion des étudiants</h1>
          <p>Recherchez un étudiant et activez ou désactivez l&apos;accès à son compte.</p>
        </div>
      </div>

      <AdminNav />

      <div className="card mb-2">
        <label htmlFor="admin-student-search" className="eyebrow" style={{ marginBottom: 8 }}>Recherche</label>
        <input
          id="admin-student-search"
          type="search"
          className="form-control"
          placeholder="Rechercher par nom, prénom, matricule, groupe ou email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      {loading ? <TableSkeleton rows={6} /> : (
      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Étudiant</th>
              <th>Matricule / Groupe</th>
              <th>Email</th>
              <th>Emprunts</th>
              <th>Compte</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr><td colSpan={6} className="text-muted" style={{ textAlign: 'center', padding: '24px' }}>
                {search ? 'Aucun étudiant ne correspond à cette recherche.' : 'Aucun étudiant inscrit.'}
              </td></tr>
            ) : (
              students.map((st) => (
                <tr key={st.id}>
                  <td><strong>{st.prenom} {st.nom}</strong></td>
                  <td>
                    {st.matricule}
                    <div className="text-muted" style={{ fontSize: '12px' }}>{st.groupe}</div>
                  </td>
                  <td>{st.email}</td>
                  <td>
                    <span className="badge badge-info" style={{ marginRight: '4px' }}>
                      {st.emprunts_actifs} actif(s)
                    </span>
                    {st.emprunts_retard > 0 && (
                      <span className="badge badge-danger">{st.emprunts_retard} retard(s)</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${st.actif === 1 ? 'badge-success' : 'badge-danger'}`}>
                      {st.actif === 1 ? 'Actif' : 'Désactivé'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${st.actif === 1 ? 'btn-danger' : 'btn-success'}`}
                      onClick={() => toggleActive(st)}
                    >
                      {st.actif === 1 ? 'Désactiver' : 'Activer'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
}
