import React from 'react';

export function BookCardSkeleton() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton skeleton-cover" />
      <div className="skeleton-body">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line title" />
        <div className="skeleton skeleton-line medium" />
        <div className="skeleton skeleton-line rule" />
        <div className="skeleton skeleton-line pill" style={{ marginTop: '16px' }} />
      </div>
    </div>
  );
}

export function BooksGridSkeleton({ count = 6 }) {
  return (
    <div className="books-grid" role="status" aria-label="Chargement des ouvrages">
      {Array.from({ length: count }, (_, i) => (
        <BookCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="skeleton-table" role="status" aria-label="Chargement des données">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton skeleton-table-row" />
      ))}
    </div>
  );
}

export function LoadingText({ children = 'Chargement...' }) {
  return (
    <div className="page-loader" role="status">
      {children}
    </div>
  );
}

export function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-outline" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({ message, onRetry, retryLabel = 'Réessayer' }) {
  return (
    <div className="alert alert-danger" role="alert">
      <span>{message || 'Une erreur est survenue lors du chargement.'}</span>
      {onRetry && (
        <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}
