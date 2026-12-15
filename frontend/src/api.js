// Small wrapper around fetch that adds the JWT and turns errors into exceptions.
const TOKEN_KEY = "jobtrack_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function request(path, { method = "GET", body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) {
    payload = new URLSearchParams(form);
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(`/api${path}`, { method, headers, body: payload });
  if (res.status === 401 && token) setToken(null);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const detail = Array.isArray(data.detail) ? data.detail.map((d) => d.msg).join(", ") : data.detail;
    throw new Error(detail || `Request failed (${res.status})`);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  register: (email, password) => request("/auth/register", { method: "POST", body: { email, password } }),
  login: (email, password) => request("/auth/login", { method: "POST", form: { username: email, password } }),
  list: (params) => request(`/applications?${new URLSearchParams(params)}`),
  stats: () => request("/applications/stats"),
  create: (data) => request("/applications", { method: "POST", body: data }),
  update: (id, data) => request(`/applications/${id}`, { method: "PATCH", body: data }),
  remove: (id) => request(`/applications/${id}`, { method: "DELETE" }),
};
