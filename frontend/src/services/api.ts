import axios, { AxiosError, InternalAxiosRequestConfig } from "axios"

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

// Attach JWT access token to every request
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem("saida_access_token")
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401 by attempting refresh; on failure, clear session
let isRefreshing = false
let refreshSubscribers: ((token: string) => void)[] = []

const onRefreshed = (token: string) => {
  refreshSubscribers.forEach((cb) => cb(token))
  refreshSubscribers = []
}

const addSubscriber = (cb: (token: string) => void) => {
  refreshSubscribers.push(cb)
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    if (error.response?.status === 401 && !originalRequest._retry) {
      const refreshToken = localStorage.getItem("saida_refresh_token")
      if (!refreshToken) {
        clearSession()
        window.location.href = "/login"
        return Promise.reject(error)
      }

      if (!isRefreshing) {
        isRefreshing = true
        try {
          const { data } = await axios.post(`${API_BASE_URL}/api/v1/auth/refresh`, {
            refresh_token: refreshToken,
          })
          localStorage.setItem("saida_access_token", data.access_token)
          localStorage.setItem("saida_refresh_token", data.refresh_token)
          isRefreshing = false
          onRefreshed(data.access_token)
        } catch (err) {
          isRefreshing = false
          clearSession()
          window.location.href = "/login"
          return Promise.reject(err)
        }
      }

      return new Promise((resolve) => {
        addSubscriber((token: string) => {
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${token}`
          }
          resolve(api(originalRequest))
        })
      })
    }

    return Promise.reject(error)
  }
)

export function clearSession() {
  localStorage.removeItem("saida_access_token")
  localStorage.removeItem("saida_refresh_token")
  localStorage.removeItem("saida_user")
}

export function setSession(accessToken: string, refreshToken: string, user: unknown) {
  localStorage.setItem("saida_access_token", accessToken)
  localStorage.setItem("saida_refresh_token", refreshToken)
  localStorage.setItem("saida_user", JSON.stringify(user))
}

export function getStoredUser() {
  const raw = localStorage.getItem("saida_user")
  return raw ? JSON.parse(raw) : null
}

export function isAuthenticated() {
  return !!localStorage.getItem("saida_access_token")
}

export default api
