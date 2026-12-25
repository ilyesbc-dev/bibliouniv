import React, { useEffect, useState } from 'react';
import { apiRequest, resolveCoverUrl } from '../../api/client';
import AdminNav from '../../components/AdminNav';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton, ErrorState } from '../../components/States';

const EMPTY_FORM = {
  id: null,
  titre: '',
  auteur: '',
  editeur: '',
  annee: '',
  isbn: '',
  resume: '',
  categorie_id: '',
  nb_exemplaires: 1,
  nb_disponibles: 1,
};

function CoverThumb({ src, alt }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) return <span className="thumb-placeholder">Sans img</span>;
  return <img src={src} alt={alt} className="thumb-cover" onError={() => setFailed(true)} />;
}

export default function AdminBooks() {
  const { toast } = useToast();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [coverFile, setCoverFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Annule la recherche précédente dès que la saisie change ou que le composant démonte.
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/admin/livres.php', {
          params: { q: search },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setBooks(data.books || []);
          setCategories(data.categories || []);
        }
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

  // Libérer l'URL blob lors du changement de fichier ou fermeture
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const openCreateModal = () => {
    setForm({ ...EMPTY_FORM, categorie_id: categories[0]?.id || '' });
    setCoverFile(null);
    setPreviewUrl(null);
    setFormOpen(true);
  };

  const openEditModal = (book) => {
    setForm({
      id: book.id,
      titre: book.titre,
      auteur: book.auteur,
      editeur: book.editeur || '',
      annee: book.annee || '',
      isbn: book.isbn || '',
      resume: book.resume || '',
      categorie_id: book.categorie_id,
      nb_exemplaires: book.nb_exemplaires,
      nb_disponibles: book.nb_disponibles,
    });
    setCoverFile(null);
    setPreviewUrl(resolveCoverUrl(book.couverture_url));
    setFormOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      toast.error('Format invalide : uniquement JPG ou PNG.');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('L\'image dépasse la taille maximale de 2 Mo.');
      e.target.value = '';
      return;
    }

    setCoverFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== null && v !== undefined) fd.append(k, String(v));
      });
      if (coverFile) {
        fd.append('couverture', coverFile);
      }

      const action = form.id ? 'update' : 'create';
      const res = await apiRequest(`/admin/livres.php?action=${action}`, {
        method: 'POST',
        body: fd,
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
    setDeleting(true);
    try {
      const res = await apiRequest('/admin/livres.php?action=delete', {
        method: 'POST',
        body: { id: deleteTarget.id },
      });
      toast.success(res.message);
      setDeleteTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container section">
      <div className="page-header flex-between">
        <div>
          <h1>Gestion des livres</h1>
          <p>Ajoutez, modifiez ou supprimez les ouvrages du catalogue avec image de couverture.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          + Ajouter un livre
        </button>
      </div>

      <AdminNav />

      <div className="card mb-2">
        <label htmlFor="admin-book-search" className="eyebrow" style={{ marginBottom: 8 }}>Recherche dans le catalogue</label>
        <input
          id="admin-book-search"
          type="search"
          className="form-control"
          placeholder="Rechercher par titre, auteur ou ISBN..."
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
              <th>Couverture</th>
              <th>Titre / Auteur</th>
              <th>Catégorie</th>
              <th>ISBN</th>
              <th>Exemplaires</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {books.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-muted" style={{ textAlign: 'center', padding: '24px' }}>
                  {search ? 'Aucun livre ne correspond à cette recherche.' : 'Aucun livre enregistré.'}
                </td>
              </tr>
            ) : (
              books.map((book) => {
                const src = resolveCoverUrl(book.couverture_url);
                return (
                  <tr key={book.id}>
                    <td>
                      <CoverThumb src={src} alt={book.titre} />
                    </td>
                    <td>
                      <strong>{book.titre}</strong>
                      <div className="text-muted" style={{ fontSize: '0.82rem' }}>{book.auteur}</div>
                    </td>
                    <td>{book.categorie_nom}</td>
                    <td>{book.isbn || '—'}</td>
                    <td>
                      <span className={`badge ${book.nb_disponibles > 0 ? 'badge-success' : 'badge-danger'}`}>
                        {book.nb_disponibles} / {book.nb_exemplaires}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditModal(book)}>
                          Modifier
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(book)}>
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      )}

      {/* Modale Ajout / Modification */}
      <Modal
        isOpen={formOpen}
        title={form.id ? 'Modifier le livre' : 'Ajouter un nouveau livre'}
        onClose={() => setFormOpen(false)}
        maxWidth="680px"
      >
        <form onSubmit={handleSave}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="bk-titre">Titre *</label>
              <input id="bk-titre" className="form-control" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="bk-auteur">Auteur *</label>
              <input id="bk-auteur" className="form-control" value={form.auteur} onChange={(e) => setForm({ ...form, auteur: e.target.value })} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="bk-cat">Catégorie *</label>
              <select id="bk-cat" className="form-control" value={form.categorie_id} onChange={(e) => setForm({ ...form, categorie_id: e.target.value })} required>
                <option value="">Sélectionner...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.nom}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="bk-isbn">ISBN</label>
              <input id="bk-isbn" className="form-control" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="bk-editeur">Éditeur</label>
              <input id="bk-editeur" className="form-control" value={form.editeur} onChange={(e) => setForm({ ...form, editeur: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="bk-annee">Année</label>
              <input id="bk-annee" type="number" className="form-control" value={form.annee} onChange={(e) => setForm({ ...form, annee: e.target.value })} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="bk-ex">Nombre d&apos;exemplaires</label>
              <input id="bk-ex" type="number" min="1" className="form-control" value={form.nb_exemplaires} onChange={(e) => setForm({ ...form, nb_exemplaires: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="bk-disp">Exemplaires disponibles</label>
              <input id="bk-disp" type="number" min="0" className="form-control" value={form.nb_disponibles} onChange={(e) => setForm({ ...form, nb_disponibles: e.target.value })} required />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="bk-resume">Résumé</label>
            <textarea id="bk-resume" className="form-control" rows={3} value={form.resume} onChange={(e) => setForm({ ...form, resume: e.target.value })} />
          </div>

          <div className="form-group">
            <label htmlFor="bk-cover">Image de couverture (JPG/PNG, max 2 Mo)</label>
            <input id="bk-cover" type="file" accept="image/jpeg,image/png" className="form-control" onChange={handleFileChange} />
            {previewUrl && (
              <div className="upload-preview">
                <img src={previewUrl} alt="Aperçu de la couverture" />
                <span className="field-hint">
                  {coverFile ? `Nouveau fichier : ${coverFile.name}` : 'Couverture actuelle'}
                </span>
              </div>
            )}
          </div>

          <div className="modal-inline-footer">
            <button type="button" className="btn btn-outline" onClick={() => setFormOpen(false)}>Annuler</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Enregistrement...' : form.id ? 'Enregistrer les modifications' : 'Ajouter le livre'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modale de confirmation de suppression AJAX */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        title="Confirmer la suppression"
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setDeleteTarget(null)}>Annuler</button>
            <button type="button" className="btn btn-danger" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Suppression...' : 'Supprimer définitivement'}
            </button>
          </>
        }
      >
        <p>
          Êtes-vous sûr de vouloir supprimer le livre <strong>« {deleteTarget?.titre} »</strong> ?
          Cette action supprimera également son image de couverture associée.
        </p>
      </Modal>
    </div>
  );
}
