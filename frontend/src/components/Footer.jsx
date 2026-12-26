import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <div className="footer-brand">BiblioUniv</div>
          <p className="footer-desc">
            Plateforme numérique de gestion de la bibliothèque universitaire — Projet Licence 3 ISIL.
            Consultez le catalogue, réservez vos ouvrages et suivez vos emprunts en ligne.
          </p>
        </div>

        <div>
          <h4>Navigation</h4>
          <ul className="footer-links">
            <li><Link to="/">Accueil</Link></li>
            <li><Link to="/catalogue">Catalogue des livres</Link></li>
            <li><Link to="/contact">Nous contacter</Link></li>
            <li><Link to="/login">Connexion</Link></li>
          </ul>
        </div>

        <div>
          <h4>Horaires d&apos;ouverture</h4>
          <ul className="footer-hours">
            <li>Dimanche – Jeudi <span>08h30 – 17h30</span></li>
            <li>Samedi <span>09h00 – 13h00</span></li>
            <li>Vendredi <span>Fermé</span></li>
          </ul>
        </div>

        <div>
          <h4>Contact &amp; Règles</h4>
          <p className="footer-desc">
            Bâtiment B, Campus Universitaire<br />
            Email : contact@bibliouniv.dz<br />
            Emprunt : 14 jours · Max 3 actifs
          </p>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container">
          <span>© {new Date().getFullYear()} BiblioUniv — Licence 3 ISIL. Tous droits réservés. · <a href="https://openlibrary.org/" target="_blank" rel="noreferrer">Couvertures : Open Library</a></span>
        </div>
      </div>
    </footer>
  );
}
