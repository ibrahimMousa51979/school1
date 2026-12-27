import axios from "axios";

// Default: same-origin "/api" (Vite dev proxy locally, Nginx in production).
// Set VITE_API_URL only when the API lives on a different domain.
const configured = import.meta.env.VITE_API_URL || import.meta.env.VITE_SCHOOL_API_URL || "";
export const apiBaseURL = configured || "/api";
export const socketURL = configured || undefined; // undefined = same origin
// 90s timeout: free hosting (Render) may need ~a minute to wake up.
const api = axios.create({ baseURL: apiBaseURL, timeout: 90000 });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("school_token");
  config.headers = config.headers ?? {};
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers["Accept-Language"] = localStorage.getItem("school_lang") || "ar";
  return config;
});
api.interceptors.response.use((response) => response, (error) => {
  if (error?.response?.status === 401) {
    localStorage.removeItem("school_token");
    localStorage.removeItem("school_user");
    window.dispatchEvent(new Event("school:unauthorized"));
  }
  return Promise.reject(error);
});
export default api;
