import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function Login() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Veuillez saisir votre email et votre mot de passe.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login(email.trim(), password);
      toast.success(data.message);
      if (data.user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/etudiant/dashboard');
      }
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1>Connexion</h1>
        <p className="auth-subtitle">Accédez à votre espace étudiant ou administrateur BiblioUniv.</p>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="login-email">Adresse email</label>
            <input
              id="login-email"
              type="email"
              className="form-control"
              placeholder="prenom.nom@univ.dz"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Mot de passe</label>
            <input
              id="login-password"
              type="password"
              className="form-control"
              placeholder="Votre mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <div className="auth-footer">
          Pas encore inscrit ? <Link to="/register">Créer un compte étudiant</Link>
        </div>

        <div className="demo-accounts">
          <span className="eyebrow">Comptes de démonstration</span><br />
          Admin : <code>admin@bibliouniv.dz</code> / <code>Admin@2026</code><br />
          Étudiant : <code>yasmine.amrani@univ.dz</code> / <code>Student@2026</code>
        </div>
      </div>
    </div>
  );
}
