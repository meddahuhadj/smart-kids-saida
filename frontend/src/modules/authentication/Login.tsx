import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import api from "@/services/api"
import { setSession } from "@/services/api"
import { Eye, EyeOff, AlertTriangle, Login as LoginIcon } from "lucide-react"

export default function Login() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const formData = new URLSearchParams()
      formData.set("username", username)
      formData.set("password", password)

      const res = await api.post("/api/v1/auth/token", formData, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      })
      const { access_token, refresh_token } = res.data

      const meRes = await api.get("/api/v1/auth/me")
      setSession(access_token, refresh_token, meRes.data)

      navigate("/dashboard")
    } catch (err: any) {
      setError(
        err.response?.data?.detail || t("invalid_credentials")
      )
    } finally {
      setLoading(false)
    }
  }

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng as any)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-saida-50 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-3">
            <LoginIcon className="w-8 h-8 text-saida-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">{t("app_name")}</h2>
          <p className="text-gray-600 mt-2">{t("welcome")}</p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t("username")}
            </label>
            <div className="relative">
              <input
                type="text"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-saida-500 focus:border-saida-500 outline-none transition-all"
                placeholder={t("enter_username")}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t("password")}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-saida-500 focus:border-saida-500 outline-none transition-all pr-10"
                placeholder={t("enter_password")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-saida-600 hover:bg-saida-700 disabled:bg-gray-300 text-white font-semibold py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <svg className="w-5 h-5 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : t("sign_in")}
          </button>

          <div className="text-center text-sm text-gray-500">
            <a href="#" className="text-saida-600 hover:underline">
              {t("forgot_password")}
            </a>
          </div>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100 flex justify-between items-center text-xs text-gray-500">
          <span>{t("language")}</span>
          <div className="flex gap-2">
            <button
              onClick={() => changeLanguage("ar")}
              className={`px-2 py-1 rounded border ${
                i18n.language === "ar"
                  ? "bg-saida-600 text-white border-saida-600"
                  : "bg-white text-gray-600 border-gray-300"
              }`}
            >
              {t("arabic")}
            </button>
            <button
              onClick={() => changeLanguage("fr")}
              className={`px-2 py-1 rounded border ${
                i18n.language === "fr"
                  ? "bg-saida-600 text-white border-saida-600"
                  : "bg-white text-gray-600 border-gray-300"
              }`}
            >
              {t("french")}
            </button>
            <button
              onClick={() => changeLanguage("en")}
              className={`px-2 py-1 rounded border ${
                i18n.language === "en"
                  ? "bg-saida-600 text-white border-saida-600"
                  : "bg-white text-gray-600 border-gray-300"
              }`}
            >
              {t("english")}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
