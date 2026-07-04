const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

function authHeaders() {
  const token = localStorage.getItem("crisisiq_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handle(res) {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || JSON.stringify(body);
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  return res.json();
}

// ---------------- Auth ----------------

export async function loginRequest(username, password) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return handle(res);
}

export async function registerRequest(username, password, admin_code) {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, admin_code: admin_code || undefined }),
  });
  return handle(res);
}

export async function fetchMe() {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    headers: { ...authHeaders() },
  });
  return handle(res);
}

// ---------------- Reports ----------------

export async function submitReport(payload) {
  const res = await fetch(`${API_BASE}/api/reports`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(payload),
  });
  return handle(res);
}

export async function listReports() {
  // admin only -- full incident list
  const res = await fetch(`${API_BASE}/api/reports`, { headers: { ...authHeaders() } });
  return handle(res);
}

export async function listMyReports() {
  const res = await fetch(`${API_BASE}/api/reports/mine`, { headers: { ...authHeaders() } });
  return handle(res);
}

export async function getReport(id) {
  const res = await fetch(`${API_BASE}/api/reports/${id}`, { headers: { ...authHeaders() } });
  return handle(res);
}

export async function getMapPins() {
  const res = await fetch(`${API_BASE}/api/reports/map`, { headers: { ...authHeaders() } });
  return handle(res);
}

export async function prioritizeReport(id, priority_override, note) {
  const res = await fetch(`${API_BASE}/api/reports/${id}/prioritize`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ priority_override, note }),
  });
  return handle(res);
}

// ---------------- Uploads ----------------

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/api/uploads`, {
    method: "POST",
    headers: { ...authHeaders() }, // do NOT set Content-Type manually for FormData
    body: formData,
  });
  return handle(res);
}

export function resolveImageUrl(path) {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${API_BASE}${path}`;
}

export { API_BASE };
