import React, { useState } from 'react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function Contact() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState({
    nom: user ? `${user.prenom} ${user.nom}` : '',
    email: user?.email || '',
    sujet: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.nom.trim().length < 2) next.nom = 'Veuillez indiquer votre nom.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Adresse email invalide.';
    if (form.sujet.trim().length < 3) next.sujet = 'Sujet trop court.';
    if (form.message.trim().length < 10) next.message = 'Le message doit contenir au moins 10 caractères.';

    if (Object.keys(next).length > 0) {
      setErrors(next);
      toast.error('Veuillez corriger les champs du formulaire.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/ajax/contact.php', {
        method: 'POST',
        body: form,
      });
      toast.success(data.message);
      setForm((prev) => ({ ...prev, sujet: '', message: '' }));
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container section">
      <div className="page-header">
        <h1>Contactez la bibliothèque</h1>
        <p>Une question, une suggestion d&apos;acquisition ou une demande de renseignement ? Écrivez-nous.</p>
      </div>

      <div style={{ maxWidth: '760px' }}>
        <div className="card">
          <h2 className="mb-2">Envoyer un message</h2>
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="contact-nom">Nom complet</label>
                <input id="contact-nom" name="nom" className="form-control" value={form.nom} onChange={handleChange} required />
                {errors.nom && <span className="field-error">{errors.nom}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="contact-email">Adresse email</label>
                <input id="contact-email" name="email" type="email" className="form-control" value={form.email} onChange={handleChange} required />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="contact-sujet">Sujet</label>
              <input id="contact-sujet" name="sujet" className="form-control" placeholder="Ex: Suggestion d'ouvrage" value={form.sujet} onChange={handleChange} required />
              {errors.sujet && <span className="field-error">{errors.sujet}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="contact-message">Message</label>
              <textarea id="contact-message" name="message" className="form-control" rows={5} value={form.message} onChange={handleChange} required />
              {errors.message && <span className="field-error">{errors.message}</span>}
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Envoi en cours...' : 'Envoyer le message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
