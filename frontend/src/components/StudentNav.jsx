import React from 'react';
import { NavLink } from 'react-router-dom';

export default function StudentNav() {
  return (
    <nav className="admin-subnav" aria-label="Navigation étudiant">
      <NavLink to="/etudiant/dashboard">Tableau de bord</NavLink>
      <NavLink to="/etudiant/emprunts">Emprunts</NavLink>
      <NavLink to="/etudiant/historique">Historique</NavLink>
      <NavLink to="/etudiant/profil">Profil</NavLink>
    </nav>
  );
}
