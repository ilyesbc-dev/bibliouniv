import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import AdminNav from '../../components/AdminNav';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton, ErrorState } from '../../components/States';

export default function AdminCategories() {
  const { toast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ id: null, nom: '', description: '' });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    apiRequest('/admin/categories.php', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setCategories(data.categories || []);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  const openCreate = () => {
    setForm({ id: null, nom: '', description: '' });
    setFormOpen(true);
  };

  const openEdit = (cat) => {
    setForm({ id: cat.id, nom: cat.nom, description: cat.description || '' });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const action = form.id ? 'update' : 'create';
      const res = await apiRequest('/admin/categories.php', {
        method: 'POST',
        body: { action, ...form },
      });
      toast.success(res.message);
      setFormOpen(false);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await apiRequest('/admin/categories.php', {
        method: 'POST',
        body: { action: 'delete', id: deleteTarget.id },
      });
      toast.success(res.message);
      setDeleteTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="container section">
      <div className="page-header flex-between">
        <div>
          <h1>Gestion des catégories</h1>
          <p>Organisez le catalogue par disciplines académiques.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + Nouvelle catégorie
        </button>
      </div>

      <AdminNav />

      {error && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      {loading ? <TableSkeleton rows={5} /> : (
      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Description</th>
              <th>Livres</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.length === 0 ? (
              <tr><td colSpan={4} className="text-muted" style={{ textAlign: 'center', padding: '24px' }}>Aucune catégorie.</td></tr>
            ) : (
              categories.map((cat) => (
                <tr key={cat.id}>
                  <td><strong>{cat.nom}</strong></td>
                  <td className="text-muted">{cat.description || '—'}</td>
                  <td><span className="badge badge-info">{cat.nb_livres}</span></td>
                  <td>
                    <div className="table-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(cat)}>Modifier</button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(cat)}>Supprimer</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      )}

      <Modal isOpen={formOpen} title={form.id ? 'Modifier la catégorie' : 'Nouvelle catégorie'} onClose={() => setFormOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label htmlFor="cat-nom">Nom *</label>
            <input id="cat-nom" className="form-control" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required />
          </div>
          <div className="form-group">
            <label htmlFor="cat-desc">Description</label>
            <textarea id="cat-desc" className="form-control" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="modal-inline-footer">
            <button type="button" className="btn btn-outline" onClick={() => setFormOpen(false)}>Annuler</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        title="Supprimer la catégorie"
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setDeleteTarget(null)}>Annuler</button>
            <button type="button" className="btn btn-danger" onClick={confirmDelete}>Supprimer</button>
          </>
        }
      >
        <p>Voulez-vous vraiment supprimer la catégorie <strong>{deleteTarget?.nom}</strong> ?</p>
      </Modal>
    </div>
  );
}
