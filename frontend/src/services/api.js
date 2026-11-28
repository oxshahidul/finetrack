import axios from "axios";
import toast from "react-hot-toast";

// Prefer the configured URL. Fallback to the live Render API on Vercel,
// and to the Vite dev proxy (/api) when running locally.
const baseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://finetrack-backend-qvid.onrender.com/api"
    : "/api");

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 30000,
});

// Attach Authorization header from localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("finetrack_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "Network error. Please try again.";

    if (error?.response?.status === 401) {
      // Unauthorized — clear and redirect
      const isAuthEndpoint = error.config?.url?.includes("/auth/");
      if (!isAuthEndpoint) {
        localStorage.removeItem("finetrack_token");
        localStorage.removeItem("finetrack_user");
        if (!window.location.pathname.startsWith("/login")) {
          toast.error("Session expired. Please login again.");
          setTimeout(() => (window.location.href = "/login"), 800);
        }
      }
    }
    return Promise.reject({ ...error, message });
  }
);

export default api;
