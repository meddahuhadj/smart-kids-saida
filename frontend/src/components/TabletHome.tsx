import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useSelector, useDispatch } from "react-redux"
import { API_BASE_URL } from "@/services/api"
import { logout } from "@/services/api"
import {
  BookOpen,
  GraduationCap,
  Game2,
  Trophy,
  Video,
  Building,
  Tablet,
  BarChart3,
  ShieldAlert,
  LogOut,
  Menu,
  Search,
  Settings,
} from "lucide-react"

const NAV_ITEMS = [
  { key: "library", label: "digital_library", icon: BookOpen, color: "saida-600" },
  { key: "elearning", label: "e_learning", icon: GraduationCap, color: "saida-600" },
  { key: "games", label: "educational_games", icon: Game2, color: "saida-600" },
  { key: "champions", label: "champions", icon: Trophy, color: "saida-600" },
  { key: "virtual", label: "virtual_classes", icon: Video, color: "saida-600" },
  { key: "children", label: "children", icon: Building, color: "saida-600" },
  { key: "devices", label: "devices", icon: Tablet, color: "saida-600" },
  { key: "reports", label: "reports", icon: BarChart3, color: "saida-600" },
]

export default function TabletHome() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const { t, i18n } = useTranslation()
  const dispatch = useDispatch()

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng as any)
  }

  const handleLogout = () => {
    localStorage.removeItem("saida_access_token")
    localStorage.removeItem("saida_refresh_token")
    localStorage.removeItem("saida-user")
    window.location.href = "/login"
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top bar */}
      <header className="flex items-center justify-between p-4 bg-white border-b border-gray-200">
        <div className="flex items-center gap-3">
          <BookOpen className="w-6 h-6 text-saida-600" />
          <span className="text-xl font-bold text-gray-900">{t("app_name")}</span>
        </div>

        <div className="flex items-center gap-2">
          {["ar", "fr", "en"].map((lng) => (
            <button
              key={lng}
              onClick={() => changeLanguage(lng)}
              className={`p-2 rounded bg-${
                i18n.language === lng ? "saida-100 text-saida-700 border-saida-600" : "bg-white text-gray-600 border-gray-300"
              } text-xs`}
            >
              {lng.toUpperCase()}
            </button>
          ))}
          <button
            onClick={handleLogout}
            className="p-2 rounded text-red-500 hover:bg-red-50"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 p-6 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {NAV_ITEMS.map((item) => (
            <div
              key={item.key}
              className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:hover:border-saida-500 transition-colors cursor-pointer"
              onClick={() => window.location.hash = `/${item.key}`}
            >
              <div className="flex items-center gap-3 mb-3">
                <item.icon className={`w-6 h-6 text-${item.color}`} />
                <span className="text-lg font-medium text-gray-900">{t(item.label)}</span>
              </div>
              <p className="text-sm text-gray-500">{t(`module_coming_soon`)}</p>
            </div>
          ))}
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-saida-50 rounded-xl p-6 border border-gray-100"
            >
              <p className="text-sm font-medium text-gray-500">Metric {i}</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">0</p>
            </div>
          ))}
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-8 text-center">
          <h2 className="text-xl font-bold text-blue-900 mb-2">
            {t("tablet_home")}
          </h2>
          <p className="text-blue-700">
            SMART KIDS SAÏDA — Plateforme unifiée d'éducation numérique pour les
            bibliothèques publiques de la Wilaya de Saïda. Sélectionnez un module
            ci-dessus pour accéder aux services éducatifs.
          </p>
          <p className="text-blue-600 mt-4">
            {t("offline_mode")} : {t("online_mode")}
          </p>
        </div>
      </main>

      {/* Bottom navigation bar */}
      <footer className="p-4 bg-white border-t border-gray-200">
        <div className="flex justify-around text-sm text-gray-500">
          <div>
            <BookOpen className="w-4 h-4 mb-1" />
            <span>{t("digital_library")}</span>
          </div>
          <div>
            <GraduationCap className="w-4 h-4 mb-1" />
            <span>{t("e_learning")}</span>
          </div>
          <div>
            <Game2 className="w-4 h-4 mb-1" />
            <span>{t("educational_games")}</span>
          </div>
        </div>
        <div className="flex justify-around text-sm text-gray-500 mt-2">
          <div>
            <Trophy className="w-4 h-4 mb-1" />
            <span>{t("champions")}</span>
          </div>
          <div>
            <Video className="w-4 h-4 mb-1" />
            <span>{t("virtual_classes")}</span>
          </div>
        </div>
      </footer>
    </div>
  )
}