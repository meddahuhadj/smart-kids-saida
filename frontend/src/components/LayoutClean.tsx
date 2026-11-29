import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  Gamepad2 as Game2,
  Trophy,
  Video,
  User,
  Building,
  Tablet,
  BarChart3,
  ShieldAlert,
  LogOut,
  Menu,
} from "lucide-react";
import ModuleWorkspace from "./ModuleWorkspace";
import PreferenceControls from "./PreferenceControls";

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
];

export default function LayoutClean() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [mobileMenu, setMobileMenu] = useState(false);

  const isActive = (key: string) =>
    location.pathname === `/${key}` || location.pathname === `/${key}/`;

  return (
    <div className="flex h-screen overflow-hidden bg-[#f5f7f3] dark:bg-slate-950">
      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between p-3 bg-white border-b border-gray-200 z-20 dark:bg-slate-950 dark:border-slate-800">
        <button
          onClick={() => {
            setMobileMenu(!mobileMenu);
            setSidebarOpen(!sidebarOpen);
          }}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-200"
          aria-label={t("menu")}
          aria-expanded={sidebarOpen}
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="flex items-center gap-2 text-lg font-bold text-gray-900">
          <BookOpen className="w-5 h-5 text-saida-600" />
          <span className="font-bold">{t("app_name")}</span>
        </h1>
        <PreferenceControls compact />
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 start-0 z-30 flex w-64 flex-col bg-white border-e border-gray-200 transform transition-transform duration-300 ease-in-out dark:bg-slate-950 dark:border-slate-800 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 md:static md:inset-0`}
      >
        <div className="p-4 border-b border-gray-200 dark:border-slate-800">
          <h1 className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-slate-100">
            <BookOpen className="w-5 h-5 text-saida-600" />
            <span>{t("app_name")}</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">{t("welcome")}</p>
        </div>

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                onClick={() => {
                  navigate(`/${item.key}`);
                  setSidebarOpen(false);
                  setMobileMenu(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  isActive(item.key)
                    ? "bg-saida-50 text-saida-700 font-semibold border-e-2 border-saida-600"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{t(item.labelKey)}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-4 border-t border-gray-200">
          <PreferenceControls />
          <button
            onClick={() => {
              localStorage.removeItem("saida_access_token");
              localStorage.removeItem("saida_refresh_token");
              localStorage.removeItem("saida_user");
              navigate("/login");
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{t("logout")}</span>
          </button>
        </div>
      </aside>

      {mobileMenu && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => {
            setMobileMenu(false);
            setSidebarOpen(false);
          }}
        />
      )}

      {/* Main content */}
      <div className={`flex-1 overflow-y-auto p-6 md:p-8`}>
        <ModuleWorkspace />
      </div>
    </div>
  );
}
