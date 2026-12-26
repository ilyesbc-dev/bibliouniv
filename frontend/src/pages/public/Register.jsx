import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function Register() {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    matricule: '',
    groupe: '',
    email: '',
    password: '',
    confirm_password: '',
  });
  const [errors, setErrors] = useState({});
  const [uniqueStatus, setUniqueStatus] = useState({ email: null, matricule: null });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  // Vérification AJAX d'unicité en temps réel pour l'email (debounced 400ms)
  useEffect(() => {
    const val = form.email.trim();
    if (!val || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      setUniqueStatus((s) => ({ ...s, email: null }));
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest('/ajax/check_unique.php', {
          params: { field: 'email', value: val },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setUniqueStatus((s) => ({ ...s, email: res.available }));
      } catch (err) {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) {
          setUniqueStatus((s) => ({ ...s, email: null }));
        }
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [form.email]);

  // Vérification AJAX d'unicité en temps réel pour le matricule (debounced 400ms)
  useEffect(() => {
    const val = form.matricule.trim();
    if (val.length < 4) {
      setUniqueStatus((s) => ({ ...s, matricule: null }));
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest('/ajax/check_unique.php', {
          params: { field: 'matricule', value: val },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setUniqueStatus((s) => ({ ...s, matricule: res.available }));
      } catch (err) {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) {
          setUniqueStatus((s) => ({ ...s, matricule: null }));
        }
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [form.matricule]);

  const validateClient = () => {
    const next = {};
    if (form.nom.trim().length < 2) next.nom = 'Le nom doit contenir au moins 2 caractères.';
    if (form.prenom.trim().length < 2) next.prenom = 'Le prénom doit contenir au moins 2 caractères.';
    if (form.matricule.trim().length < 4) next.matricule = 'Le matricule doit contenir au moins 4 caractères.';
    if (uniqueStatus.matricule === false) next.matricule = 'Ce matricule est déjà enregistré.';
    if (form.groupe.trim().length < 2) next.groupe = 'Veuillez indiquer votre groupe (ex: ISIL-1).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Adresse email invalide.';
    if (uniqueStatus.email === false) next.email = 'Cette adresse email est déjà utilisée.';
    if (new TextEncoder().encode(form.password).length < 12 || new TextEncoder().encode(form.password).length > 72) next.password = 'Le mot de passe doit contenir entre 12 et 72 octets.';
    if (form.password !== form.confirm_password) next.confirm_password = 'Les mots de passe ne correspondent pas.';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      toast.error('Veuillez corriger les champs signalés.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await register(form);
      toast.success(data.message);
      navigate('/login');
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1>Inscription étudiant</h1>
        <p className="auth-subtitle">Créez votre compte pour réserver des livres et suivre vos emprunts.</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reg-nom">Nom</label>
              <input id="reg-nom" name="nom" className="form-control" value={form.nom} onChange={handleChange} required />
              {errors.nom && <span className="field-error">{errors.nom}</span>}
            </div>
            <div className="form-group">
              <label htmlFor="reg-prenom">Prénom</label>
              <input id="reg-prenom" name="prenom" className="form-control" value={form.prenom} onChange={handleChange} required />
              {errors.prenom && <span className="field-error">{errors.prenom}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reg-matricule">Matricule</label>
              <input
                id="reg-matricule"
                name="matricule"
                className="form-control"
                placeholder="Ex: 202331045199"
                value={form.matricule}
                onChange={handleChange}
                required
              />
              {errors.matricule ? (
                <span className="field-error">{errors.matricule}</span>
              ) : uniqueStatus.matricule === true ? (
                <span className="field-ok">Matricule disponible</span>
              ) : uniqueStatus.matricule === false ? (
                <span className="field-error">Ce matricule est déjà enregistré.</span>
              ) : null}
            </div>

            <div className="form-group">
              <label htmlFor="reg-groupe">Groupe</label>
              <input
                id="reg-groupe"
                name="groupe"
                className="form-control"
                placeholder="Ex: ISIL-1"
                value={form.groupe}
                onChange={handleChange}
                required
              />
              {errors.groupe && <span className="field-error">{errors.groupe}</span>}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Adresse email universitaire</label>
            <input
              id="reg-email"
              name="email"
              type="email"
              className="form-control"
              placeholder="prenom.nom@univ.dz"
              value={form.email}
              onChange={handleChange}
              required
            />
            {errors.email ? (
              <span className="field-error">{errors.email}</span>
            ) : uniqueStatus.email === true ? (
              <span className="field-ok">Adresse email disponible</span>
            ) : uniqueStatus.email === false ? (
              <span className="field-error">Cette adresse email est déjà utilisée.</span>
            ) : null}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reg-password">Mot de passe</label>
              <input
                id="reg-password"
                name="password"
                type="password"
                className="form-control"
                value={form.password}
                onChange={handleChange}
                required
              />
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>
            <div className="form-group">
              <label htmlFor="reg-confirm">Confirmer le mot de passe</label>
              <input
                id="reg-confirm"
                name="confirm_password"
                type="password"
                className="form-control"
                value={form.confirm_password}
                onChange={handleChange}
                required
              />
              {errors.confirm_password && <span className="field-error">{errors.confirm_password}</span>}
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Création du compte...' : 'S\'inscrire'}
          </button>
        </form>

        <div className="auth-footer">
          Déjà inscrit ? <Link to="/login">Se connecter</Link>
        </div>
      </div>
    </div>
  );
}
