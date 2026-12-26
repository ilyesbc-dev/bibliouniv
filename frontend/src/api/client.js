/** Fetch wrapper: same-origin production API, bounded requests, safe read retries. */
const env = import.meta.env || {};
export const API_BASE_URL = (env.PROD
  ? '/api'
  : env.VITE_API_BASE || 'http://localhost/bibliouniv/backend').replace(/\/$/, '');

export function resolveCoverUrl(path) {
  if (typeof path !== 'string' || !path) return null;
  if (/^https:\/\//i.test(path)) return path;
  if (!/^\/?uploads\/[a-zA-Z0-9._-]+$/.test(path)) return null;
  return `${API_BASE_URL}/${path.replace(/^\//, '')}`;
}

// Use exact edition ISBNs and let missing covers fall back to local artwork.
export function normalizeISBN(value) {
  const isbn = String(value || '').replace(/[\s-]/g, '').toUpperCase();
  if (/^\d{13}$/.test(isbn)) {
    const sum = [...isbn].reduce((n, digit, i) => n + Number(digit) * (i % 2 ? 3 : 1), 0);
    return sum % 10 === 0 ? isbn : null;
  }
  if (/^\d{9}[\dX]$/.test(isbn)) {
    const sum = [...isbn].reduce((n, digit, i) => n + (digit === 'X' ? 10 : Number(digit)) * (10 - i), 0);
    return sum % 11 === 0 ? isbn : null;
  }
  return null;
}

export function getIsbnCoverUrl(value) {
  const isbn = normalizeISBN(value);
  if (!isbn || env.VITE_OPEN_LIBRARY_COVERS === 'false') return null;
  return `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`;
}

export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, headers = {}, params, signal, timeoutMs = 12000 } = options;
  const verb = method.toUpperCase();
  let url = `${API_BASE_URL}/${endpoint.replace(/^\//, '')}`;
  if (params) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') search.append(key, String(value));
    }
    if (search.size) url += (url.includes('?') ? '&' : '?') + search.toString();
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const safeRead = verb === 'GET' || verb === 'HEAD';
  const fetchOptions = {
    method: verb,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(safeRead ? {} : { 'X-Biblio-Request': '1' }),
      ...(isFormData || body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: isFormData ? body : JSON.stringify(body) }),
  };
  for (let attempt = 0; attempt < (safeRead ? 2 : 1); attempt++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(cancel, timeoutMs);
    let retry = false;
    try {
      const response = await fetch(url, { ...fetchOptions, signal: controller.signal });
      if (safeRead && attempt === 0 && [502, 503, 504].includes(response.status)) {
        retry = true;
      } else {
        const type = response.headers.get('content-type') || '';
        if (!type.includes('application/json')) {
          const error = new Error('Le serveur a renvoyé une réponse inattendue. Réessayez dans quelques instants.');
          error.status = response.status;
          throw error;
        }
        let data;
        try { data = await response.json(); }
        catch { throw new Error('Réponse du serveur illisible. Veuillez réessayer.'); }
        if (!response.ok || data?.success === false) {
          const error = new Error(data?.message || `Erreur serveur (${response.status}).`);
          error.status = response.status;
          error.errors = data?.errors || null;
          error.data = data;
          throw error;
        }
        if (!data || typeof data !== 'object') throw new Error('Réponse du serveur invalide.');
        return data;
      }
    } catch (error) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const network = controller.signal.aborted || error instanceof TypeError;
      if (network && safeRead && attempt === 0) retry = true;
      else if (network) {
        throw new Error(safeRead
          ? 'Le serveur met trop de temps à répondre ou est indisponible. Réessayez.'
          : 'Connexion interrompue. Vérifiez si votre action a été enregistrée avant de réessayer.');
      } else throw error;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
    if (retry) await new Promise(resolve => setTimeout(resolve, 500));
  }
}
