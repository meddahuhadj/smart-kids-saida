import { useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { useTranslation } from "react-i18next"
import {
  Sidebar,
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  Game2,
  Trophy,
  Video,
  User,
  Building,
  Tablet,
  BarChart3,
  ShieldAlert,
  LogOut,
  Menu,
  ChevronLeft,
  Language,
} from "lucide-react"

const NAV_ITEMS = [
  { key: "dashboard", labelKey: "dashboard", icon: LayoutDashboard },
  { key: "library", labelKey: "digital_library", icon: BookOpen },
  { key: "elearning", labelKey: "e_learning", icon: GraduationCap },
  { key: "games", labelKey: "educational_games", icon: Game2 },
  { key: "champions", labelKey: "champions", icon: Trophy },
  { key: "virtual", labelKey: "virtual_classes", icon: Video },
  { key: "children", labelKey: "children", icon: User },
  { key: "municipalities", labelKey: "municipalities", icon: Building },
  { key: "devices", labelKey: "devices", icon: Tablet },
  { key: "reports", labelKey: "reports", icon: BarChart3 },
  { key: "admin", labelKey: "administration", icon: ShieldAlert },
]

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const navigate = useNavigate()
  const location = useLocation()
  const { t, i18n } = useTranslation()
  const [mobileMenu, setMobileMenu] = useState(false)

  const isActive = (key: string) =>
    location.pathname === `/${key}` || location.pathname === `/${key}/`

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng as any)
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between p-3 bg-white border-b border-gray-200 z-20">
        <button
          onClick={() => setMobileMenu(!mobileMenu)}
          className="p-2 rounded-lg hover:bg-gray-100 text-gray-700"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="flex items-center gap-2 text-lg font-bold text-gray-900">
          <BookOpen className="w-5 h-5 text-saida-600" />
          <span className="font-bold">{t("app_name")}</span>
        </h1>
        <div className="flex gap-1">
          {["ar", "fr", "en"].map((lng) => (
            <button
              key={lng}
              onClick={() => changeLanguage(lng)}
              className={`px-2 py-1 rounded text-xs border ${
                i18n.language === lng
                  ? "bg-saida-600 text-white border-saida-600"
                  : "bg-white text-gray-600 border-gray-300"
              }`}
            >
              {lng.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 md:static md:inset-0`}
      >
        <div className="p-4 border-b border-gray-200">
          <h1 className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <BookOpen className="w-5 h-5 text-saida-600" />
            <span>{t("app_name")}</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">{t("welcome")}</p>
        </div>

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
        <div className="mt-auto p-4 border-t border-gray-200">
          <div className="mb-3">
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2 block">
              {t("language")}
            </label>
            <div className="flex gap-1">
              {["ar", "fr", "en"].map((lng) => (
                <button
                  key={lng}
                  onClick={() => changeLanguage(lng)}
                  className={`px-2 py-1 rounded text-xs border ${
                    i18n.language === lng
                      ? "bg-saida-600 text-white border-saida-600"
                      : "bg-white text-gray-600 border-gray-300"
                  }`}
                >
                  {lng.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={() => {
              localStorage.removeItem("saida_access_token")
              localStorage.removeItem("saida_refresh_token")
              localStorage.removeItem("saida_user")
              navigate("/login")
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{t("logout")}</span>
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileMenu && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}

      {/* Main content */}
      <div className={`flex-1 overflow-y-auto p-6 md:p-8`}>
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t("dashboard")}</h1>
            <p className="text-gray-600">{t("welcome")}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden md:inline-block px-3 py-1.5 rounded-full bg-saida-100 text-saida-700 text-sm font-medium">
              🟢 {t("online_mode")}
            </span>
            <button className="p-2 rounded-lg hover:bg-gray-200 text-gray-600">
              <span className="w-5 h-5">🔔</span>
            </button>
            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-bold">
              AD
            </div>
          </div>
        </header>

        {/* Stats cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <p className="text-sm font-medium text-gray-500">Metric {i}</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">0</p>
            </div>
          ))}
        </div>

        {/* Coming soon notice */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-6">
          <h2 className="text-lg font-bold text-blue-900 mb-2">
            {t("module_coming_soon")}
          </h2>
          <p className="text-blue-700">
            The full module implementations (digital library, e-learning, games, champions, etc.)
            are being built incrementally. Phase 1 delivers the unified foundation: shared
            authentication, organizations, devices, children, and multilingual UI.
          </p>
        </div>
      </div>
    </div>
  )
}

              <button
                key={item.key}
                onClick={() => {
                  navigate(`/${item.key}`)
                  setSidebarOpen(false)
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  isActive(item.key)
                    ? "bg-saida-50 text-saida-700 font-semibold border-r-2 border-saida-600"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{t(item.labelKey)}</span>
              </button>
            )
          })}
        </nav>
