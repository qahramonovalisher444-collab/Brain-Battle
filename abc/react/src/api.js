const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://brain-battle-vwkk.onrender.com').replace(/\/$/, '');

export async function api(path, options = {}) {
  const { token, ...requestOptions } = options;
  const headers = new Headers(requestOptions.headers || {});

  if (requestOptions.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Token ${token}`);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api${path}`, { ...requestOptions, headers });
  } catch {
    throw new Error('Serverga ulanib bo‘lmadi. Internet yoki API manzilini tekshiring.');
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    if (response.status >= 500) {
      throw new Error('API serverda xatolik. Render’da DATABASE_URL va migrate holatini tekshiring.');
    }
    const error = new Error(payload?.detail || Object.values(payload || {}).flat().join(' ') || `So‘rov bajarilmadi (${response.status}).`);
    error.status = response.status;
    throw error;
  }

  return payload;
}

export function asList(payload) {
  if (Array.isArray(payload)) return payload;
  return Array.isArray(payload?.results) ? payload.results : [];
}
