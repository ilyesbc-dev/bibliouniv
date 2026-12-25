import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import AdminNav from '../../components/AdminNav';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton, ErrorState } from '../../components/States';

export default function AdminMessages() {
  const { toast } = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    apiRequest('/admin/messages.php', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setMessages(data.messages || []);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  const handleAction = async (id, action) => {
    try {
      const res = await apiRequest('/admin/messages.php', {
        method: 'POST',
        body: { id, action },
      });
      toast.success(res.message);
      setReloadKey((k) => k + 1);
      if (action === 'delete' && selected?.id === id) {
        setSelected(null);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openMessage = (msg) => {
    setSelected(msg);
    if (msg.lu === 0) {
      handleAction(msg.id, 'mark_read');
    }
  };

  return (
    <div className="container section">
      <div className="page-header">
        <h1>Messages de contact</h1>
        <p>Consultez et traitez les demandes envoyées depuis le formulaire de contact.</p>
      </div>

      <AdminNav />

      {error && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

      {loading ? <TableSkeleton rows={5} /> : (
      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Expéditeur</th>
              <th>Sujet</th>
              <th>Date</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {messages.length === 0 ? (
              <tr><td colSpan={5} className="text-muted" style={{ textAlign: 'center', padding: '24px' }}>Aucun message reçu.</td></tr>
            ) : (
              messages.map((msg) => (
                <tr key={msg.id} className={msg.lu === 0 ? 'row-unread' : ''}>
                  <td>
                    {msg.nom}
                    <div className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 400 }}>{msg.email}</div>
                  </td>
                  <td>{msg.sujet}</td>
                  <td>{msg.date_envoi.slice(0, 16)}</td>
                  <td>
                    <span className={`badge ${msg.lu === 0 ? 'badge-warning' : 'badge-success'}`}>
                      {msg.lu === 0 ? 'Non lu' : 'Lu'}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openMessage(msg)}>
                        Lire
                      </button>
                      {msg.lu === 0 ? (
                        <button type="button" className="btn btn-success btn-sm" onClick={() => handleAction(msg.id, 'mark_read')}>
                          Marquer lu
                        </button>
                      ) : (
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => handleAction(msg.id, 'mark_unread')}>
                          Non lu
                        </button>
                      )}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleAction(msg.id, 'delete')}>
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      )}

      <Modal
        isOpen={Boolean(selected)}
        title={selected?.sujet || 'Message'}
        onClose={() => setSelected(null)}
        footer={
          <button type="button" className="btn btn-outline" onClick={() => setSelected(null)}>Fermer</button>
        }
      >
        {selected && (
          <div>
            <p><strong>De :</strong> {selected.nom} ({selected.email})</p>
            <p><strong>Date :</strong> {selected.date_envoi}</p>
            <p style={{ whiteSpace: 'pre-line', lineHeight: 1.7, paddingTop: '16px', marginTop: '16px', borderTop: '1px solid var(--border)' }}>
              {selected.message}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
