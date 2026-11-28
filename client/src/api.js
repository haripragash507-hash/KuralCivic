// Thin fetch wrapper around the KuralCivic REST API (same-origin; Vite proxies /api in dev).
async function req(path, opts = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
const post = (path, body) => req(path, { method: 'POST', body: JSON.stringify(body) });

export const api = {
  health: () => req('/api/health'),
  extract: (text, location) => post('/api/grievances/extract', { text, location }),
  createTicket: (ticket) => post('/api/grievances', ticket),
  listTickets: (params) => {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v && v !== 'All'));
    return req('/api/grievances?' + new URLSearchParams(clean));
  },
  setStatus: (id, status) => req(`/api/grievances/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  matchSchemes: (text) => post('/api/schemes/match', { text }),
};
