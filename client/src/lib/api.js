import axios from 'axios'

// Backend URL — works in dev (proxy) and production (Render backend)
function getBaseURL() {
  // If explicitly set at build time, use it
  if (import.meta.env.VITE_API_URL) {
    return `https://${import.meta.env.VITE_API_URL}/api`
  }
  // In production on Render, the backend is at matatu-king.onrender.com
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
    return 'https://matatu-king.onrender.com/api'
  }
  // Local dev — Vite proxy
  return '/api'
}

const api = axios.create({ baseURL: getBaseURL() })

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('pz_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(
  (r) => r.data,
  (err) => {
    const msg = err.response?.data?.error || err.message
    return Promise.reject(new Error(msg))
  }
)

export default api
