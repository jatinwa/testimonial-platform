// Empty by default so relative /api calls go through Vite's dev proxy
// (see vite.config.js) — set VITE_API_BASE_URL for a build that talks to a
// separately-hosted backend.
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

async function request(path, options) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const isJson = res.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await res.json() : null;

  if (!res.ok) {
    const error = new Error(body?.message || `Request failed (${res.status})`);
    error.status = res.status;
    error.body = body;
    throw error;
  }

  return body;
}

export function submitTestimonial(formData) {
  return request("/api/testimonials", { method: "POST", body: formData });
}

export function listTestimonials(status) {
  const query = status ? `?status=${status}` : "";
  return request(`/api/testimonials${query}`);
}

export function moderateTestimonial(id, status) {
  return request(`/api/testimonials/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

export function getWall({ page = 1, limit = 9 } = {}) {
  return request(`/api/wall?page=${page}&limit=${limit}`);
}
