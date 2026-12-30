const API_BASE = (import.meta.env?.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
const CHUNK_UPLOAD_BYTES = 750 * 1024; // 750 KB chunks bypass strict 1 MB reverse-proxy body limits

function generateUploadId() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 18)}`.padEnd(32, '0');
}

/**
 * Secure API client with automatic CSRF protection header (X-Requested-With)
 * and HttpOnly cookie credentials inclusion.
 */
async function request(path, { method = 'GET', body, isFormData = false } = {}) {
  const headers = {
    'X-Requested-With': 'LaFontApp',
  };

  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const targetUrl = API_BASE && path.startsWith('/') ? `${API_BASE}${path}` : path;

  const res = await fetch(targetUrl, {
    method,
    credentials: 'include',
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {
      error:
        res.status === 413
          ? 'El servidor web rechazó el tamaño del archivo (HTTP 413).'
          : 'Respuesta inesperada del servidor.',
    };
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Error HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // Public endpoints
  getBootstrap: () => request('/api/public/bootstrap'),
  getCabins: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.check_in) qs.set('check_in', params.check_in);
    if (params.check_out) qs.set('check_out', params.check_out);
    if (params.guests) qs.set('guests', String(params.guests));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/public/cabins${query}`);
  },
  getCabin: (slugOrId) => request(`/api/public/cabins/${encodeURIComponent(slugOrId)}`),
  getCabinAvailability: (id) => request(`/api/public/cabins/${id}/availability`),
  createReservation: (payload) =>
    request('/api/public/reservations', { method: 'POST', body: payload }),
  trackVisit: (payload) =>
    request('/api/public/visit', { method: 'POST', body: payload }),

  // Auth endpoints
  login: (email, password) =>
    request('/api/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  getMe: () => request('/api/auth/me'),
  changePassword: (currentPassword, newPassword) =>
    request('/api/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    }),

  // Admin endpoints
  getDashboard: () => request('/api/admin/dashboard'),
  resetVisits: () => request('/api/admin/visits/reset', { method: 'POST' }),
  uploadImage: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return request('/api/admin/upload', { method: 'POST', body: fd, isFormData: true });
  },
  uploadMedia: async (file, { onProgress } = {}) => {
    if (file.size <= CHUNK_UPLOAD_BYTES) {
      const fd = new FormData();
      fd.append('media', file);
      const result = await request('/api/admin/upload-media', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      if (onProgress) onProgress(100);
      return result;
    }

    const uploadId = generateUploadId();
    const totalChunks = Math.ceil(file.size / CHUNK_UPLOAD_BYTES);
    let finalResult = null;

    for (let idx = 0; idx < totalChunks; idx += 1) {
      const start = idx * CHUNK_UPLOAD_BYTES;
      const end = Math.min(file.size, start + CHUNK_UPLOAD_BYTES);
      const slice = file.slice(start, end);

      const fd = new FormData();
      fd.append('uploadId', uploadId);
      fd.append('chunkIndex', String(idx));
      fd.append('totalChunks', String(totalChunks));
      fd.append('mimeType', file.type || 'application/octet-stream');
      fd.append('fileName', file.name || 'video.mp4');
      fd.append('chunk', slice, file.name || 'chunk.bin');

      if (onProgress && idx === totalChunks - 1) {
        onProgress(99);
      }

      finalResult = await request('/api/admin/upload-media/chunk', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });

      if (onProgress) {
        onProgress(Math.round(((idx + 1) / totalChunks) * 100));
      }
    }

    return finalResult;
  },
  getAdminCabins: () => request('/api/admin/cabins'),
  createCabin: (payload) => request('/api/admin/cabins', { method: 'POST', body: payload }),
  updateCabin: (id, payload) =>
    request(`/api/admin/cabins/${id}`, { method: 'PUT', body: payload }),
  deleteCabin: (id) => request(`/api/admin/cabins/${id}`, { method: 'DELETE' }),

  getBlockedDates: (cabinId, refresh = false) =>
    request(`/api/admin/cabins/${cabinId}/blocked-dates${refresh ? '?refresh=1' : ''}`),
  blockDates: (cabinId, payload) =>
    request(`/api/admin/cabins/${cabinId}/blocked-dates`, { method: 'POST', body: payload }),
  unblockDates: (cabinId, dates) =>
    request(`/api/admin/cabins/${cabinId}/blocked-dates`, {
      method: 'DELETE',
      body: { dates },
    }),

  getReservations: (status) =>
    request(`/api/admin/reservations${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  updateReservation: (id, payload) =>
    request(`/api/admin/reservations/${id}`, { method: 'PATCH', body: payload }),
  createManualReservation: (payload) =>
    request('/api/admin/reservations/manual', { method: 'POST', body: payload }),
  deleteReservation: (id) => request(`/api/admin/reservations/${id}`, { method: 'DELETE' }),

  getSections: () => request('/api/admin/sections'),
  updateSection: (key, payload) =>
    request(`/api/admin/sections/${key}`, { method: 'PUT', body: payload }),

  getSettings: () => request('/api/admin/settings'),
  updateSettings: (payload) => request('/api/admin/settings', { method: 'PUT', body: payload }),
  getAuditLogs: () => request('/api/admin/audit-logs'),
  getIcalStatus: () => request('/api/ical/status'),
  getGoogleCalendarStatus: () => request('/api/admin/google-calendar/status'),
  syncGoogleCalendar: () => request('/api/admin/google-calendar/sync', { method: 'POST' }),
};
