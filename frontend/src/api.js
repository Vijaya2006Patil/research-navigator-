
// All communication with the Flask REST API lives here.
const BASE = import.meta.env.VITE_API_URL || "/api";

// Each browser gets a unique ID for its saved plans.
function userId() {
  let id = localStorage.getItem("rn_user");

  if (!id) {
    id =
      (window.crypto && crypto.randomUUID && crypto.randomUUID()) ||
      `u${Date.now()}${Math.random().toString(16).slice(2)}`;

    localStorage.setItem("rn_user", id);
  }

  return id;
}

async function request(path, options = {}) {
  let res;

  try {
    res = await fetch(BASE + path, {
      ...options,

      // Allow the browser to send and receive the Render session cookie.
      credentials: "include",

      headers: {
        "Content-Type": "application/json",
        "X-User-Id": userId(),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error(
      "Cannot reach the server. Please check your internet connection."
    );
  }

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;

    try {
      const j = await res.json();
      if (j.error) msg = j.error;
    } catch {
      // Ignore invalid JSON responses.
    }

    throw new Error(msg);
  }

  return res;
}

const json = async (path, options) =>
  (await request(path, options)).json();

const post = (path, body) =>
  json(path, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const api = {
  register: (body) => post("/auth/register", body),

  login: (body) => post("/auth/login", body),

  currentUser: () => json("/auth/me"),

  logout: () => post("/auth/logout", {}),

  chat: (body) => post("/chat", body),

  explain: (body) => post("/explain", body),

  suggestTopics: (body) => post("/topics/suggest", body),

  comparePapers: (body) => post("/papers/compare", body),

  generatePlan: (body) => post("/plan/generate", body),

  savePlan: (record) => post("/plans", record),

  listPlans: () => json("/plans"),

  deletePlan: (id) =>
    json(`/plans/${id}`, { method: "DELETE" }),

  searchPapers: (q) =>
    json(`/papers?q=${encodeURIComponent(q)}`),

  planPdf: async (record) =>
    (
      await request("/plan/pdf", {
        method: "POST",
        body: JSON.stringify(record),
      })
    ).blob(),
};

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = filename;

  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}
