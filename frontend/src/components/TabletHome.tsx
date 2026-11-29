import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import {
  BookOpen,
  GraduationCap,
  Gamepad2 as Game2,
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
import PreferenceControls from "./PreferenceControls"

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
  const { t } = useTranslation()
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem("saida_access_token")
    localStorage.removeItem("saida_refresh_token")
    localStorage.removeItem("saida-user")
    navigate("/login", { replace: true })
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col dark:bg-slate-950">
      {/* Top bar */}
      <header className="flex items-center justify-between p-4 bg-white border-b border-gray-200 dark:bg-slate-950 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <BookOpen className="w-6 h-6 text-saida-600" />
          <span className="text-xl font-bold text-gray-900">{t("app_name")}</span>
        </div>

        <div className="flex items-center gap-2">
          <PreferenceControls compact />
          <button
            onClick={handleLogout}
            className="p-2 rounded text-red-500 hover:bg-red-50"
            aria-label={t("logout")}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 p-6 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {NAV_ITEMS.map((item) => (
            <button
              type="button"
              key={item.key}
              className="min-h-32 w-full text-start bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:border-saida-500 focus-visible:ring-2 focus-visible:ring-saida-500 transition-colors dark:bg-slate-900 dark:border-slate-700"
              onClick={() => navigate(`/${item.key}`)}
              aria-label={`${t(item.label)} — ${t("module_coming_soon")}`}
            >
              <div className="flex items-center gap-3 mb-3">
                <item.icon className={`w-6 h-6 text-${item.color}`} />
                <span className="text-lg font-medium text-gray-900">{t(item.label)}</span>
              </div>
              <p className="text-sm text-gray-500 dark:text-slate-400">{t(`module_coming_soon`)}</p>
            </button>
          ))}
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-saida-50 rounded-xl p-6 border border-gray-100 dark:bg-slate-900 dark:border-slate-700"
            >
              <p className="text-sm font-medium text-gray-500 dark:text-slate-400">{t("metric")} {i}</p>
              <p className="text-2xl font-bold text-gray-900 mt-1 dark:text-slate-100">0</p>
            </div>
          ))}
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-8 text-center">
          <h2 className="text-xl font-bold text-blue-900 mb-2">
            {t("tablet_home")}
          </h2>
          <p className="text-blue-700">
            {t("tablet_description")}
          </p>
          <p className="text-blue-600 mt-4">
            {t("offline_mode")} : {t("online_mode")}
          </p>
        </div>
      </main>

      {/* Bottom navigation bar */}
      <footer className="p-4 bg-white border-t border-gray-200 dark:bg-slate-950 dark:border-slate-800">
        <nav aria-label={t("mobile_navigation")} className="flex justify-around text-sm text-gray-500 dark:text-slate-400">
          <button type="button" onClick={() => navigate("/library")} className="flex flex-col items-center">
            <BookOpen className="w-4 h-4 mb-1" />
            <span>{t("digital_library")}</span>
          </button>
          <button type="button" onClick={() => navigate("/elearning")} className="flex flex-col items-center">
            <GraduationCap className="w-4 h-4 mb-1" />
            <span>{t("e_learning")}</span>
          </button>
          <button type="button" onClick={() => navigate("/games")} className="flex flex-col items-center">
            <Game2 className="w-4 h-4 mb-1" />
            <span>{t("educational_games")}</span>
          </button>
        </nav>
        <nav aria-label={t("more_navigation")} className="flex justify-around text-sm text-gray-500 dark:text-slate-400 mt-2">
          <button type="button" onClick={() => navigate("/champions")} className="flex flex-col items-center">
            <Trophy className="w-4 h-4 mb-1" />
            <span>{t("champions")}</span>
          </button>
          <button type="button" onClick={() => navigate("/virtual")} className="flex flex-col items-center">
            <Video className="w-4 h-4 mb-1" />
            <span>{t("virtual_classes")}</span>
          </button>
        </nav>
      </footer>
    </div>
  )
}