import React, { useState } from 'react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StudentNav from '../../components/StudentNav';

export default function StudentProfile() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();

  const [info, setInfo] = useState({
    nom: user?.nom || '',
    prenom: user?.prenom || '',
    groupe: user?.groupe || '',
    email: user?.email || '',
  });
  const [passwords, setPasswords] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const handleInfoSubmit = async (e) => {
    e.preventDefault();
    setSavingInfo(true);
    try {
      const data = await apiRequest('/etudiant/profil.php', {
        method: 'POST',
        body: { action: 'update_info', ...info },
      });
      updateUser(data.user);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingInfo(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (new TextEncoder().encode(passwords.new_password).length < 12 || new TextEncoder().encode(passwords.new_password).length > 72) {
      toast.error('Le nouveau mot de passe doit contenir entre 12 et 72 octets.');
      return;
    }
    if (passwords.new_password !== passwords.confirm_password) {
      toast.error('La confirmation ne correspond pas au nouveau mot de passe.');
      return;
    }

    setSavingPwd(true);
    try {
      const data = await apiRequest('/etudiant/profil.php', {
        method: 'POST',
        body: { action: 'change_password', ...passwords },
      });
      toast.success(data.message);
      setPasswords({ old_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="container section">
      <div className="page-header">
        <h1>Mon profil</h1>
        <p>Matricule : <strong>{user?.matricule}</strong> · Membre depuis le {user?.date_inscription?.slice(0, 10) || '—'}</p>
      </div>

      <StudentNav />

      <div className="contact-grid">
        <div className="card">
          <h2 className="mb-2">Informations personnelles</h2>
          <form onSubmit={handleInfoSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="prof-nom">Nom</label>
                <input
                  id="prof-nom"
                  className="form-control"
                  value={info.nom}
                  onChange={(e) => setInfo({ ...info, nom: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="prof-prenom">Prénom</label>
                <input
                  id="prof-prenom"
                  className="form-control"
                  value={info.prenom}
                  onChange={(e) => setInfo({ ...info, prenom: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="prof-groupe">Groupe</label>
                <input
                  id="prof-groupe"
                  className="form-control"
                  value={info.groupe}
                  onChange={(e) => setInfo({ ...info, groupe: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="prof-email">Email</label>
                <input
                  id="prof-email"
                  type="email"
                  className="form-control"
                  value={info.email}
                  onChange={(e) => setInfo({ ...info, email: e.target.value })}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingInfo}>
              {savingInfo ? 'Enregistrement...' : 'Mettre à jour mes informations'}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 className="mb-2">Changer mon mot de passe</h2>
          <form onSubmit={handlePasswordSubmit}>
            <div className="form-group">
              <label htmlFor="pwd-old">Ancien mot de passe</label>
              <input
                id="pwd-old"
                type="password"
                className="form-control"
                value={passwords.old_password}
                onChange={(e) => setPasswords({ ...passwords, old_password: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="pwd-new">Nouveau mot de passe</label>
              <input
                id="pwd-new"
                type="password"
                className="form-control"
                value={passwords.new_password}
                onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="pwd-confirm">Confirmer le nouveau mot de passe</label>
              <input
                id="pwd-confirm"
                type="password"
                className="form-control"
                value={passwords.confirm_password}
                onChange={(e) => setPasswords({ ...passwords, confirm_password: e.target.value })}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingPwd}>
              {savingPwd ? 'Modification...' : 'Modifier le mot de passe'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
