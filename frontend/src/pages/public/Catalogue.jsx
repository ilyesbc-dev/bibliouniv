import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import BookCard from '../../components/BookCard';
import { BooksGridSkeleton, EmptyState, ErrorState } from '../../components/States';

export default function Catalogue() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('categorie_id') || '';

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery.trim());
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [availability, setAvailability] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const gridRef = useRef(null);

  // Debounce 250ms pour éviter de spammer books_search.php à chaque frappe
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // AbortController : une frappe rapide annule toute requête en cours,
  // afin qu'aucun résultat périmé ne remplace la recherche actuelle.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    apiRequest('/ajax/books_search.php', {
      params: {
        q: debouncedQuery,
        categorie_id: categoryId,
        disponibilite: availability,
        page,
        limit: 9,
      },
      signal: controller.signal,
    })
      .then((data) => {
        setBooks(data.books || []);
        setCategories(data.categories || []);
        setPagination(data.pagination || { page: 1, total_pages: 1, total: 0 });
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, categoryId, availability, page, reloadKey]);

  const handleReset = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setCategoryId('');
    setAvailability('all');
    setSortBy('recent');
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const sortedBooks = [...books].sort((a, b) => {
    if (sortBy === 'title') {
      return (a.titre || '').localeCompare(b.titre || '', 'fr');
    }
    if (sortBy === 'year_desc') {
      return (Number(b.annee) || 0) - (Number(a.annee) || 0);
    }
    if (sortBy === 'available') {
      return (Number(b.nb_disponibles) || 0) - (Number(a.nb_disponibles) || 0);
    }
    return 0;
  });

  const goToPage = (nextPage) => {
    setPage(nextPage);
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const hasFilters = Boolean(searchInput || categoryId || availability !== 'all');

  return (
    <div className="container section" ref={gridRef}>
      <div className="page-header">
        <div>
          <span className="eyebrow">Fonds documentaire</span>
          <h1>Catalogue de la bibliothèque</h1>
          <p>
            {pagination.total} ouvrage{pagination.total > 1 ? 's' : ''} trouvé{pagination.total > 1 ? 's' : ''} dans notre fonds documentaire.
          </p>
        </div>
      </div>

      <div className="filter-bar-compact">
        <div className="form-group">
          <label htmlFor="cat-search">Rechercher (titre, auteur, ISBN)</label>
          <div className="search-field">
            <input
              id="cat-search"
              type="search"
              className="form-control"
              placeholder="Ex: Clean Code, Tanenbaum, 978-..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearchInput('')}
                aria-label="Effacer la recherche"
                title="Effacer la recherche"
              >
                ×
              </button>
            )}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="cat-category">Catégorie</label>
          <select
            id="cat-category"
            className="form-control"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Toutes les catégories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nom}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="cat-avail">Disponibilité</label>
          <select
            id="cat-avail"
            className="form-control"
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tous</option>
            <option value="disponible">Disponible uniquement</option>
            <option value="indisponible">Indisponible</option>
          </select>
        </div>

        <button type="button" className="btn btn-outline" onClick={handleReset}>
          Effacer
        </button>
      </div>

      {loading ? (
        <BooksGridSkeleton count={9} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : books.length === 0 ? (
        <EmptyState
          title="Aucun ouvrage trouvé"
          description={hasFilters
            ? 'Essayez de modifier vos critères ou effacez les filtres pour afficher l’ensemble du catalogue.'
            : 'Aucun ouvrage n’est encore répertorié dans le catalogue.'}
          actionLabel={hasFilters ? 'Effacer les filtres' : undefined}
          onAction={hasFilters ? handleReset : undefined}
        />
      ) : (
        <>
          <div className="catalogue-toolbar">
            <span className="text-muted" style={{ fontSize: '13px' }}>
              <strong className="tabular">{sortedBooks.length}</strong> affiché{sortedBooks.length > 1 ? 's' : ''} sur{' '}
              <strong className="tabular">{pagination.total}</strong>
            </span>

            <div className="catalogue-toolbar-right">
              <div className="catalogue-sort">
                <label htmlFor="cat-sort">Trier</label>
                <select
                  id="cat-sort"
                  className="form-control"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="recent">Plus récents</option>
                  <option value="title">Titre (A–Z)</option>
                  <option value="year_desc">Année décroissante</option>
                  <option value="available">Disponibilité</option>
                </select>
              </div>

              <div className="view-toggle" role="group" aria-label="Mode d'affichage">
                <button
                  type="button"
                  className={viewMode === 'grid' ? 'is-active' : ''}
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => setViewMode('grid')}
                >
                  Grille
                </button>
                <button
                  type="button"
                  className={viewMode === 'list' ? 'is-active' : ''}
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                >
                  Liste
                </button>
              </div>
            </div>
          </div>

          <div className={viewMode === 'list' ? 'books-list' : 'books-grid'}>
            {sortedBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>

          {pagination.total_pages > 1 && (
            <nav className="pagination" aria-label="Pagination du catalogue">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                Précédent
              </button>
              <span className="pagination-label">Page {page} sur {pagination.total_pages}</span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page >= pagination.total_pages}
                onClick={() => goToPage(page + 1)}
              >
                Suivant
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
