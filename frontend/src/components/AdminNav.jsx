import React from 'react';
import { NavLink } from 'react-router-dom';

export default function AdminNav() {
  return (
    <nav className="admin-subnav" aria-label="Navigation administration">
      <NavLink to="/admin/dashboard">Tableau de bord</NavLink>
      <NavLink to="/admin/livres">Livres</NavLink>
      <NavLink to="/admin/categories">Catégories</NavLink>
      <NavLink to="/admin/etudiants">Étudiants</NavLink>
      <NavLink to="/admin/reservations">Réservations</NavLink>
      <NavLink to="/admin/emprunts">Emprunts</NavLink>
      <NavLink to="/admin/messages">Messages</NavLink>
    </nav>
  );
}
