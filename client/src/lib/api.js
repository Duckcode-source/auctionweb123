const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

let accessToken = window.localStorage.getItem("accessToken") || null;
let refreshToken = window.localStorage.getItem("refreshToken") || null;

export const getAccessToken = () => accessToken;
export const getRefreshToken = () => refreshToken;

export const setTokens = ({ accessToken: at, refreshToken: rt }) => {
  accessToken = at;
  refreshToken = rt;
  if (at) window.localStorage.setItem("accessToken", at);
  if (rt) window.localStorage.setItem("refreshToken", rt);
};

export const clearTokens = () => {
  accessToken = null;
  refreshToken = null;
  window.localStorage.removeItem("accessToken");
  window.localStorage.removeItem("refreshToken");
};

async function refreshAccessToken() {
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setTokens(data.data);
      return true;
    }
  } catch {
    /* network error */
  }
  clearTokens();
  return false;
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && auth && refreshToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed) return request(path, { method, body, auth });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data?.error?.message || "Đã xảy ra lỗi, vui lòng thử lại.");
    error.status = res.status;
    error.code = data?.error?.code;
    error.details = data?.error?.details;
    throw error;
  }
  return data.data;
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: "GET" }),
  post: (path, body, opts) => request(path, { ...opts, method: "POST", body }),
  patch: (path, body, opts) => request(path, { ...opts, method: "PATCH", body }),
  delete: (path, opts) => request(path, { ...opts, method: "DELETE" }),
};

export const uploadImage = async (file) => {
  const form = new FormData();
  form.append("image", file);
  const headers = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(`${API_BASE}/upload/image`, {
    method: "POST",
    headers,
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || "Tải ảnh thất bại.");
  return data.data.imageUrl;
};
