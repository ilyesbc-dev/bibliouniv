import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import BookCard, { BookCover } from '../../components/BookCard';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ErrorState } from '../../components/States';

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [book, setBook] = useState(null);
  const [relatedBooks, setRelatedBooks] = useState([]);
  const [userStatus, setUserStatus] = useState({});
  const [loading, setLoading] = useState(true);
  const [reserving, setReserving] = useState(false);
  const [error, setError] = useState('');

  const loadBook = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/ajax/book_detail.php', { params: { id }, signal });
      setBook(data.book);
      setUserStatus(data.user_status || {});

      if (data.book?.categorie_id) {
        apiRequest('/ajax/books_search.php', {
          params: { categorie_id: data.book.categorie_id, limit: 4, page: 1 },
          signal,
        })
          .then((rel) => {
            const filtered = (rel.books || [])
              .filter((item) => Number(item.id) !== Number(data.book.id))
              .slice(0, 3);
            setRelatedBooks(filtered);
          })
          .catch(() => {
            if (!signal?.aborted) setRelatedBooks([]);
          });
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setError(err.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    loadBook(controller.signal);
    return () => controller.abort();
  }, [loadBook]);

  const handleReserve = async () => {
    if (reserving) return;
    if (!user) {
      toast.info('Connectez-vous en tant qu\'étudiant pour réserver un livre.');
      navigate('/login');
      return;
    }

    setReserving(true);
    try {
      const data = await apiRequest('/ajax/reserve_book.php', {
        method: 'POST',
        body: { livre_id: book.id },
      });
      toast.success(data.message);
      await loadBook();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReserving(false);
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <div className="skeleton-card" aria-label="Chargement de la fiche du livre" role="status">
          <div className="book-detail-grid" style={{ padding: '24px' }}>
            <div className="skeleton skeleton-cover" />
            <div>
              <div className="skeleton skeleton-line short" />
              <div className="skeleton skeleton-line title" style={{ width: '70%', height: '26px' }} />
              <div className="skeleton skeleton-line medium" />
              <div className="skeleton skeleton-line pill" style={{ marginTop: '24px' }} />
              <div className="skeleton skeleton-line" style={{ height: '80px', marginTop: '24px' }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="container section">
        <div className="mb-2">
          <Link to="/catalogue" className="btn btn-outline btn-sm">Retour au catalogue</Link>
        </div>
        <ErrorState message={error || 'Livre introuvable.'} onRetry={() => loadBook()} />
      </div>
    );
  }

  const isAvailable = Number(book.nb_disponibles) > 0;
  const blockedByOverdue = user?.role === 'etudiant' && userStatus.has_overdue;
  const alreadyActive = user?.role === 'etudiant' && (userStatus.already_reserved || userStatus.already_borrowed);
  const count = Number(book.nb_disponibles) || 0;
  const cote = book.cote || '—';

  return (
    <div className="container section">
      <div className="mb-2">
        <Link to="/catalogue" className="btn btn-outline btn-sm">Retour au catalogue</Link>
      </div>

      <div className="card">
        <div className="book-detail-grid">
          <BookCover book={book} size="detail" />

          <div>
            <div className="book-card-meta-row" style={{ marginBottom: '4px' }}>
              {book.categorie_nom && <span className="book-category">{book.categorie_nom}</span>}
              <span className="cote">{cote}</span>
            </div>
            <h1>{book.titre}</h1>
            <p className="text-muted" style={{ marginBottom: '16px' }}>
              par <strong>{book.auteur}</strong>
            </p>

            <div className="mb-2">
              <span className={`status-dot ${isAvailable ? 'available' : 'borrowed'}`}>
                {isAvailable ? `Disponible${count > 0 ? ` (${count} exemplaire${count > 1 ? 's' : ''})` : ''}` : 'Emprunté'}
              </span>
            </div>

            <div className="detail-meta">
              <div className="detail-meta-item">
                <small>Éditeur</small>
                <strong>{book.editeur || 'Non précisé'}</strong>
              </div>
              <div className="detail-meta-item">
                <small>Année de publication</small>
                <strong>{book.annee || 'Non précisée'}</strong>
              </div>
              <div className="detail-meta-item">
                <small>ISBN</small>
                <strong>{book.isbn || 'Non précisé'}</strong>
              </div>
              <div className="detail-meta-item">
                <small>Exemplaires</small>
                <strong>{book.nb_disponibles} sur {book.nb_exemplaires}</strong>
              </div>
            </div>

            <h3>Résumé</h3>
            <p className="detail-summary">
              {book.resume || 'Aucun résumé disponible pour cet ouvrage.'}
            </p>

            {blockedByOverdue && (
              <div className="alert alert-danger">
                Réservation bloquée : vous avez au moins un emprunt en retard. Veuillez le restituer à la bibliothèque.
              </div>
            )}

            {userStatus.already_reserved && (
              <div className="alert alert-info">
                Vous avez déjà une réservation en attente pour ce livre.
              </div>
            )}

            {userStatus.already_borrowed && (
              <div className="alert alert-warning">
                Vous avez déjà ce livre en cours d&apos;emprunt.
              </div>
            )}

            {user?.role === 'admin' ? (
              <Link to="/admin/livres" className="btn btn-outline">
                Gérer cet ouvrage
              </Link>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleReserve}
                disabled={reserving || !isAvailable || blockedByOverdue || alreadyActive}
              >
                {reserving
                  ? 'Réservation en cours...'
                  : alreadyActive
                    ? 'Déjà réservé / emprunté'
                    : !isAvailable
                      ? 'Emprunté'
                      : 'Réserver ce livre'}
              </button>
            )}
          </div>
        </div>
      </div>

      {relatedBooks.length > 0 && (
        <section className="related-section" aria-labelledby="related-books-heading">
          <div className="section-header">
            <div>
              <span className="eyebrow">Dans la même discipline</span>
              <h2 id="related-books-heading">Ouvrages similaires</h2>
            </div>
            <Link to={`/catalogue?categorie_id=${book.categorie_id}`} className="btn btn-outline btn-sm">
              Voir la catégorie
            </Link>
          </div>
          <div className="books-grid">
            {relatedBooks.map((item) => (
              <BookCard key={item.id} book={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
