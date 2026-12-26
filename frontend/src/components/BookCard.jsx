import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveCoverUrl, getIsbnCoverUrl } from '../api/client';

const CATEGORY_TONES = {
  Informatique: { bg: '#DFD6C5', ink: '#1D1B18', muted: '#4A4338' },
  Littérature: { bg: '#D9CFC4', ink: '#1E1A16', muted: '#4E443B' },
  Méthodologie: { bg: '#CFD8D2', ink: '#17201B', muted: '#3D4C43' },
  Histoire: { bg: '#DBCEC8', ink: '#211815', muted: '#52403A' },
  Philosophie: { bg: '#D2D3DE', ink: '#181924', muted: '#414354' },
  Sciences: { bg: '#D7D5CB', ink: '#1D1C17', muted: '#4A473C' },
  Droit: { bg: '#CDD4DC', ink: '#151B22', muted: '#3C4652' },
  Économie: { bg: '#D8CFC9', ink: '#1F1916', muted: '#4F423B' },
  Art: { bg: '#D6CEDB', ink: '#1D1721', muted: '#493F50' },
};

const DEFAULT_TONE = { bg: '#E3DDD2', ink: '#1D1B18', muted: '#4A443B' };

export function getCategoryTone(categorie) {
  if (!categorie) return DEFAULT_TONE;
  const key = Object.keys(CATEGORY_TONES).find((k) =>
    categorie.toLowerCase().includes(k.toLowerCase())
  );
  return key ? CATEGORY_TONES[key] : DEFAULT_TONE;
}

export function BookCover({ book, size = 'card' }) {
  const uploaded = resolveCoverUrl(book?.couverture_url);
  const isbnCover = getIsbnCoverUrl(book?.isbn);
  const [failed, setFailed] = useState([]);
  useEffect(() => setFailed([]), [uploaded, isbnCover]);
  const coverSrc = [uploaded, isbnCover].find(src => src && !failed.includes(src));

  const tone = getCategoryTone(book?.categorie_nom);

  if (coverSrc) {
    return (
      <div className={`book-cover book-cover-${size}`}>
        <img
          src={coverSrc}
          alt={`Couverture de ${book.titre}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(previous => [...previous, coverSrc])}
        />
      </div>
    );
  }

  return (
    <div
      className={`book-cover book-cover-${size} book-cover-placeholder`}
      style={{
        '--cloth-bg': tone.bg,
        '--cloth-ink': tone.ink,
        '--cloth-muted': tone.muted,
      }}
    >
      <div className="cover-cloth-content">
        <div className="cover-cloth-top">
          <span className="cover-cat">{book?.categorie_nom || 'BiblioUniv'}</span>
          <span className="cover-cote">{book?.cote || '—'}</span>
        </div>
        <div className="cover-cloth-mid">
          <strong className="cover-title">{book?.titre}</strong>
        </div>
        <div className="cover-cloth-bottom">
          <span className="cover-author">{book?.auteur || 'Auteur inconnu'}</span>
        </div>
      </div>
    </div>
  );
}

export default function BookCard({ book }) {
  const available = Number(book.nb_disponibles) > 0;
  const count = Number(book.nb_disponibles) || 0;
  const cote = book.cote || '—';

  return (
    <article className="book-card">
      <Link to={`/catalogue/${book.id}`} className="book-card-media" aria-label={book.titre}>
        <BookCover book={book} size="card" />
      </Link>

      <div className="book-card-body">
        <div className="book-card-meta-row">
          <span className="book-category">{book.categorie_nom || 'Ouvrage'}</span>
          <span className="cote">{cote}</span>
        </div>
        <h3 className="book-title">
          <Link to={`/catalogue/${book.id}`}>{book.titre}</Link>
        </h3>
        <p className="book-author">{book.auteur}</p>
        <div className="book-card-footer">
          <span className={`status-dot ${available ? 'available' : 'borrowed'}`}>
            {available ? `Disponible${count > 0 ? ` (${count})` : ''}` : 'Emprunté'}
          </span>
        </div>
      </div>
    </article>
  );
}
