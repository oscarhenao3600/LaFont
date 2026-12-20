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

  const res = await fetch(path, {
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
    data = { error: 'Respuesta inesperada del servidor.' };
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
  uploadImage: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return request('/api/admin/upload', { method: 'POST', body: fd, isFormData: true });
  },
  uploadMedia: (file) => {
    const fd = new FormData();
    fd.append('media', file);
    return request('/api/admin/upload-media', { method: 'POST', body: fd, isFormData: true });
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
