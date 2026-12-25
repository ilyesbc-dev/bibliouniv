import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import BookCard from '../../components/BookCard';
import { BooksGridSkeleton, ErrorState, EmptyState } from '../../components/States';

function getCategoryMonogram(name = '') {
  const clean = name.trim();
  if (!clean) return 'BU';
  return clean
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .slice(0, 3)
    .toUpperCase();
}

export default function Home() {
  const heroRef = useRef(null);
  const contentRef = useRef(null);
  const [latestBooks, setLatestBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [publicStats, setPublicStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const loadBooks = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const [booksRes, statsRes] = await Promise.allSettled([
        apiRequest('/ajax/books_search.php', {
          params: { limit: 6, page: 1 },
          signal,
        }),
        apiRequest('/ajax/public_stats.php', { signal }),
      ]);

      if (booksRes.status === 'fulfilled') {
        const data = booksRes.value;
        setLatestBooks(data.books || []);
        if (statsRes.status === 'fulfilled' && statsRes.value?.categories?.length) {
          setCategories(statsRes.value.categories);
          setPublicStats(statsRes.value.stats || null);
        } else {
          setCategories(data.categories || []);
          setPublicStats(null);
        }
      } else if (booksRes.reason?.name !== 'AbortError') {
        throw booksRes.reason;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setError(err.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadBooks(controller.signal);
    return () => controller.abort();
  }, [loadBooks, reloadKey]);

  // Subtle GPU-composited parallax drift for the hero photograph
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return undefined;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    let rafId = null;
    const updateParallax = () => {
      const rect = heroEl.getBoundingClientRect();
      const offset = Math.max(-60, Math.min(80, -rect.top * 0.22));
      heroEl.style.setProperty('--hero-parallax', `${offset.toFixed(1)}px`);
      rafId = null;
    };

    const onScroll = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(updateParallax);
    };

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Scroll-triggered reveal for side panels & section headers
  useEffect(() => {
    const root = contentRef.current;
    if (!root) return undefined;

    const targets = root.querySelectorAll('.reveal-on-scroll');
    if (!targets.length) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [latestBooks.length]);

  const scrollToCatalog = () => {
    contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div>
      <section className="home-intro home-hero" ref={heroRef}>
        <div className="hero-bg-wrap" aria-hidden="true">
          <img
            src="/images/library-hero.jpg"
            alt=""
            className="hero-bg-img"
            loading="eager"
          />
          <div className="hero-scrim" />
          <div className="hero-light-beam" />
          <div className="hero-grain" />
        </div>

        <div className="container hero-content">
          <div className="editorial-header">
            <div className="hero-eyebrow-wrap hero-reveal hero-reveal-1">
              <span className="hero-eyebrow-rule" aria-hidden="true" />
              <span className="eyebrow">Bibliothèque centrale · Campus universitaire</span>
            </div>

            <h1 className="hero-reveal hero-reveal-2">
              Le catalogue de la bibliothèque universitaire
            </h1>

            <p className="lede hero-reveal hero-reveal-3">
              Parcourez les ouvrages du fonds documentaire, vérifiez leur disponibilité et
              réservez vos livres en ligne depuis votre espace étudiant.
            </p>

            <div className="home-actions hero-reveal hero-reveal-4">
              <Link to="/catalogue" className="btn btn-primary btn-lg">
                Explorer le catalogue
              </Link>
              <Link to="/contact" className="btn btn-hero-ghost btn-lg">
                Horaires et contact
              </Link>
            </div>
          </div>

          <button
            type="button"
            className="hero-scroll-cue hero-reveal hero-reveal-5"
            onClick={scrollToCatalog}
            aria-label="Descendre vers les dernières acquisitions"
          >
            <span className="hero-scroll-label">Découvrir le fonds</span>
            <span className="hero-scroll-line" aria-hidden="true" />
          </button>
        </div>
      </section>

      {publicStats && (
        <section className="stats-band" aria-label="Chiffres clés de la bibliothèque">
          <div className="container">
            <dl className="stats-grid">
              <div className="stat-cell">
                <dd className="stat-value">{publicStats.total_books}</dd>
                <dt className="stat-label">Ouvrages au catalogue</dt>
              </div>
              <div className="stat-cell">
                <dd className="stat-value">{publicStats.available_copies}</dd>
                <dt className="stat-label">Exemplaires disponibles</dt>
              </div>
              <div className="stat-cell">
                <dd className="stat-value">{publicStats.total_categories}</dd>
                <dt className="stat-label">Disciplines couvertes</dt>
              </div>
              <div className="stat-cell">
                <dd className="stat-value">{publicStats.total_students}</dd>
                <dt className="stat-label">Étudiants inscrits</dt>
              </div>
            </dl>
          </div>
        </section>
      )}

      <div className="container" ref={contentRef}>
        {categories.length > 0 && (
          <section className="categories-section reveal-on-scroll" aria-labelledby="categories-heading">
            <div className="section-header">
              <div>
                <span className="eyebrow">Explorer par discipline</span>
                <h2 id="categories-heading">Domaines académiques</h2>
                <p>Sélectionnez une discipline pour filtrer le catalogue.</p>
              </div>
              <Link to="/catalogue" className="btn btn-outline btn-sm">
                Tout parcourir
              </Link>
            </div>

            <div className="categories-grid">
              {categories.slice(0, 8).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/catalogue?categorie_id=${cat.id}`}
                  className="category-card"
                >
                  <div className="category-card-top">
                    <span className="category-monogram">{getCategoryMonogram(cat.nom)}</span>
                    {typeof cat.total_livres === 'number' && (
                      <span className="category-count">
                        {cat.total_livres} {cat.total_livres > 1 ? 'titres' : 'titre'}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="category-name">{cat.nom}</h3>
                    {cat.description && <p className="category-desc">{cat.description}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="section acquisitions-section" aria-labelledby="latest-acquisitions-heading">
          <div className="section-header reveal-on-scroll">
            <div>
              <span className="eyebrow">Fonds documentaire</span>
              <h2 id="latest-acquisitions-heading">Dernières acquisitions</h2>
              <p>Les six derniers ouvrages ajoutés au catalogue.</p>
            </div>
            <Link to="/catalogue" className="btn btn-outline">
              Voir tout le catalogue
            </Link>
          </div>

          {loading ? (
            <BooksGridSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
          ) : latestBooks.length === 0 ? (
            <EmptyState
              title="Aucun ouvrage disponible"
              description="Le catalogue sera bientôt enrichi de nouvelles acquisitions."
            />
          ) : (
            <div className="books-grid">
              {latestBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
