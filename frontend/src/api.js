import axios from "axios";
const baseURL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? "/api/v1" : "http://localhost:8000/api/v1");
const apiOrigin = baseURL.replace(/\/api\/v1\/?$/, "");
export const resolveAssetUrl = (url) => {
  if (!url) return url;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/")) return `${apiOrigin}${url}`;
  return url;
};
export const api = axios.create({ baseURL });
export const save = (d) => {
  if (d.access_token) localStorage.setItem("access", d.access_token);
  if (d.refresh_token) localStorage.setItem("refresh", d.refresh_token);
};
export const clearTokens = () => {
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
};
api.interceptors.request.use((c) => {
  const t = localStorage.getItem("access");
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
api.interceptors.response.use(null, async (error) => {
  const { config, response } = error;
  const refresh_token = localStorage.getItem("refresh");
  if (response?.status !== 401 || config._retry || !refresh_token || config.url === "/auth/login") throw error;
  config._retry = true;
  try {
    save((await axios.post(`${baseURL}/auth/refresh`, { refresh_token })).data);
  } catch {
    clearTokens();
    location.assign("/login");
    throw error;
  }
  return api(config);
});
