import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = null;
    const updateScroll = () => {
      const y = window.scrollY || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(y > 24);
      setProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
      rafId = null;
    };

    const onScroll = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Vous êtes déconnecté.');
      setMenuOpen(false);
      navigate('/');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const closeMenu = () => setMenuOpen(false);

  const spacePath = user?.role === 'admin'
    ? '/admin/dashboard'
    : user?.role === 'etudiant'
      ? '/etudiant/dashboard'
      : '/login';
  const spaceLabel = user?.role === 'admin'
    ? 'Administration'
    : user?.role === 'etudiant'
      ? 'Mon espace'
      : 'Espace user';

  return (
    <header className={`navbar${scrolled ? ' is-scrolled' : ''}`}>
      <div
        className="scroll-progress-bar"
        aria-hidden="true"
        style={{ transform: `scaleX(${progress})` }}
      />
      <div className="navbar-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-text">BiblioUniv</span>
          <span className="brand-subtitle">Bibliothèque universitaire</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? 'Fermer' : 'Menu'}
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Navigation principale">
          <NavLink to="/" end onClick={closeMenu}>Accueil</NavLink>
          <NavLink to="/catalogue" onClick={closeMenu}>Catalogue</NavLink>
          <NavLink to="/contact" onClick={closeMenu}>Contact</NavLink>
          <NavLink to={spacePath} onClick={closeMenu}>{spaceLabel}</NavLink>

          <div className="nav-actions">
            <button
              type="button"
              className="nav-theme-btn"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Activer le mode sombre' : 'Activer le mode clair'}
            >
              {theme === 'light' ? 'Sombre' : 'Clair'}
            </button>

            {user ? (
              <div className="nav-user">
                <span className="nav-user-badge">{user.prenom}</span>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                  Déconnexion
                </button>
              </div>
            ) : (
              <div className="nav-auth">
                <Link to="/login" className="btn btn-outline btn-sm" onClick={closeMenu}>
                  Connexion
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
                  Inscription
                </Link>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
