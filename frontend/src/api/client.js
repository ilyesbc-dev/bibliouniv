/**
 * BiblioUniv - Wrapper fetch centralisé avec support des sessions PHP et FormData
 */

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE || 'http://localhost/bibliouniv/backend';

/**
 * Construit l'URL absolue d'une image de couverture à partir du chemin retourné par PHP.
 */
export function resolveCoverUrl(couvertureUrl) {
  if (!couvertureUrl) return null;
  if (couvertureUrl.startsWith('http')) return couvertureUrl;
  return `${API_BASE_URL}${couvertureUrl.startsWith('/') ? '' : '/'}${couvertureUrl}`;
}

/**
 * Exécute une requête HTTP vers l'API PHP en incluant les cookies de session.
 */
export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, headers = {}, params, signal } = options;

  let url = `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
  if (params && typeof params === 'object') {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        search.append(key, String(value));
      }
    });
    const qs = search.toString();
    if (qs) url += (url.includes('?') ? '&' : '?') + qs;
  }

  const isFormData = body instanceof FormData;
  const fetchOptions = {
    method,
    credentials: 'include', // Obligatoire pour transmettre PHPSESSID entre Vite et PHP
    signal,
    headers: {
      ...(isFormData || body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
  };

  if (body !== undefined) {
    fetchOptions.body = isFormData ? body : JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, fetchOptions);
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Impossible de joindre le serveur API. Vérifiez que XAMPP (Apache/MySQL) est démarré.');
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = { success: response.ok, message: text || 'Réponse serveur inattendue.' };
  }

  if (!response.ok || data?.success === false) {
    const err = new Error(data?.message || `Erreur serveur (${response.status}).`);
    err.status = response.status;
    err.errors = data?.errors || null;
    err.data = data;
    throw err;
  }

  return data;
}
