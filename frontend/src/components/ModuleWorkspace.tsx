import { useCallback, useEffect, useMemo, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import {
  Activity, BarChart3, BookOpen, Building2, ChevronRight, Gamepad2,
  GraduationCap, HeartPulse, Plus, RefreshCw, ShieldCheck, Tablet,
  Trophy, UserPlus, Users,
} from "lucide-react"
import api from "@/services/api"
import ChampionsWorkspace from "./ChampionsWorkspace"
import ELearningWorkspace from "./ELearningWorkspace"

type RecordRow = Record<string, unknown>
type CountKey = "municipalities" | "libraries" | "children" | "devices" | "users"
type ChampionSummary = {
  competitions: number | null
  activeCompetitions: number | null
  teams: number | null
  sessions: number | null
  validatedSessions: number | null
}
type CountErrors = Record<CountKey, boolean>
type ChampionErrors = {
  competitions: boolean
  activeCompetitions: boolean
  teams: boolean
  sessions: boolean
  validatedSessions: boolean
}

const MODULES: Record<string, { endpoint?: string }> = {
  "/dashboard": {},
  "/library": { endpoint: "/api/v1/libraries" },
  "/elearning": {},
  "/games": {},
  "/champions": {},
  "/virtual": {},
  "/children": { endpoint: "/api/v1/children" },
  "/municipalities": { endpoint: "/api/v1/municipalities" },
  "/devices": { endpoint: "/api/v1/devices" },
  "/reports": { endpoint: "/api/v1/reports/summary" },
  "/admin": { endpoint: "/api/v1/users" },
}

function displayValue(value: unknown) {
  if (value == null) return "-"
  if (typeof value === "boolean") return value ? "✓" : "—"
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

function extractRows(data: unknown): RecordRow[] {
  if (Array.isArray(data)) return data as RecordRow[]
  if (!data || typeof data !== "object") return []
  const object = data as Record<string, unknown>
  for (const key of ["items", "data", "results", "records"]) {
    if (Array.isArray(object[key])) return object[key] as RecordRow[]
  }
  return []
}

function extractCount(data: unknown, rows: RecordRow[]): number | null {
  if (Array.isArray(data)) return data.length
  if (!data || typeof data !== "object") return null
  const object = data as Record<string, unknown>
  for (const key of ["count", "total", "total_count", "totalCount", "itemCount", "totalItems", "results_count", "records_count"]) {
    if (typeof object[key] === "number" && Number.isFinite(object[key]) && object[key] >= 0) return object[key]
  }
  for (const key of ["items", "data", "results", "records"]) {
    if (Array.isArray(object[key])) return rows.length
  }
  return null
}

function hasRecognizedRowsShape(data: unknown): boolean {
  if (Array.isArray(data)) return true
  if (!data || typeof data !== "object") return false
  const object = data as Record<string, unknown>
  return ["items", "data", "results", "records"].some((key) => Array.isArray(object[key]))
}

export default function ModuleWorkspace() {
  const location = useLocation()
  const navigate = useNavigate()
  const { i18n, t } = useTranslation()
  const module = MODULES[location.pathname] ?? MODULES["/dashboard"]
  const moduleTitleKey: Record<string, string> = {
    "/dashboard": "dashboard", "/library": "digital_library", "/elearning": "e_learning",
    "/games": "educational_games", "/champions": "champions", "/virtual": "virtual_classes",
    "/children": "children", "/municipalities": "municipalities", "/devices": "devices",
    "/reports": "reports", "/admin": "administration",
  }
  const moduleTitle = t(moduleTitleKey[location.pathname] ?? "dashboard")
  const [rows, setRows] = useState<RecordRow[]>([])
  const [counts, setCounts] = useState<Record<CountKey, number | null>>({
    municipalities: null, libraries: null, children: null, devices: null, users: null,
  })
  const [loading, setLoading] = useState(true)
  const [countsLoading, setCountsLoading] = useState(true)
  const [countsError, setCountsError] = useState(false)
  const [countErrors, setCountErrors] = useState<CountErrors>({
    municipalities: false, libraries: false, children: false, devices: false, users: false,
  })
  const [championsLoading, setChampionsLoading] = useState(true)
  const [championsError, setChampionsError] = useState(false)
  const [championErrors, setChampionErrors] = useState<ChampionErrors>({
    competitions: false, activeCompetitions: false, teams: false, sessions: false, validatedSessions: false,
  })
  const [championSummary, setChampionSummary] = useState<ChampionSummary>({
    competitions: null, activeCompetitions: null, teams: null, sessions: null, validatedSessions: null,
  })
  const [moduleError, setModuleError] = useState(false)
  const [lastRefresh, setLastRefresh] = useState(new Date())
  const [search, setSearch] = useState("")
  const [showAddMunicipality, setShowAddMunicipality] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")

  const loadModule = useCallback(() => {
    setLoading(true)
    setModuleError(false)
    if (!module.endpoint) {
      setRows([])
      setLoading(false)
      return
    }
    api.get(module.endpoint)
      .then((response) => {
        setRows(extractRows(response.data))
        setModuleError(false)
      })
      .catch(() => {
        setRows([])
        setModuleError(true)
      })
      .finally(() => setLoading(false))
  }, [module.endpoint])

  const loadCounts = useCallback(async () => {
    setCountsLoading(true)
    const endpoints: Array<[CountKey, string]> = [
      ["municipalities", "/api/v1/municipalities"],
      ["libraries", "/api/v1/libraries"],
      ["children", "/api/v1/children"],
      ["devices", "/api/v1/devices"],
      ["users", "/api/v1/users"],
    ]
    const results = await Promise.allSettled(endpoints.map(([, endpoint]) => api.get(endpoint)))
    const nextCounts: Record<CountKey, number | null> = {
      municipalities: null, libraries: null, children: null, devices: null, users: null,
    }
    const nextErrors: CountErrors = {
      municipalities: false, libraries: false, children: false, devices: false, users: false,
    }
    let hasFailure = false
    results.forEach((result, index) => {
      const key = endpoints[index][0]
      if (result.status === "fulfilled") {
        const resultRows = extractRows(result.value.data)
        const count = extractCount(result.value.data, resultRows)
        if (count === null) {
          nextErrors[key] = true
          hasFailure = true
        } else {
          nextCounts[key] = count
        }
      } else {
        nextErrors[key] = true
        hasFailure = true
      }
    })
    setCounts(nextCounts)
    setCountErrors(nextErrors)
    setCountsError(hasFailure)
    setCountsLoading(false)
    setLastRefresh(new Date())
  }, [])

  const loadChampionActivity = useCallback(async () => {
    setChampionsLoading(true)
    const endpoints = [
      "/api/v1/champions/",
      "/api/v1/champions/teams",
      "/api/v1/champions/sessions",
    ]
    const results = await Promise.allSettled(endpoints.map((endpoint) => api.get(endpoint)))
    const nextSummary: ChampionSummary = {
      competitions: null, activeCompetitions: null, teams: null, sessions: null, validatedSessions: null,
    }
    const nextErrors: ChampionErrors = {
      competitions: false, activeCompetitions: false, teams: false, sessions: false, validatedSessions: false,
    }
    let hasFailure = false

    results.forEach((result, index) => {
      if (result.status !== "fulfilled") {
        hasFailure = true
        if (index === 0) {
          nextErrors.competitions = true
          nextErrors.activeCompetitions = true
        } else if (index === 1) {
          nextErrors.teams = true
        } else {
          nextErrors.sessions = true
          nextErrors.validatedSessions = true
        }
        return
      }
      const resultRows = extractRows(result.value.data)
      const count = extractCount(result.value.data, resultRows)
      if (index === 0) {
        if (count === null) {
          nextErrors.competitions = true
          nextErrors.activeCompetitions = true
          hasFailure = true
        } else {
          nextSummary.competitions = count
          if (hasRecognizedRowsShape(result.value.data)) {
            nextSummary.activeCompetitions = resultRows.filter((row) =>
              row.is_active === true || row.is_published === true
            ).length
          } else {
            nextErrors.activeCompetitions = true
            hasFailure = true
          }
        }
      } else if (index === 1) {
        if (count === null) {
          nextErrors.teams = true
          hasFailure = true
        } else {
          nextSummary.teams = count
        }
      } else {
        if (count === null) {
          nextErrors.sessions = true
          nextErrors.validatedSessions = true
          hasFailure = true
        } else {
          nextSummary.sessions = count
          if (hasRecognizedRowsShape(result.value.data)) {
            nextSummary.validatedSessions = resultRows.filter((row) =>
              row.is_validated === true
            ).length
          } else {
            nextErrors.validatedSessions = true
            hasFailure = true
          }
        }
      }
    })

    setChampionSummary(nextSummary)
    setChampionErrors(nextErrors)
    setChampionsError(hasFailure)
    setChampionsLoading(false)
  }, [])

  useEffect(() => { loadModule() }, [loadModule])
  useEffect(() => {
    if (location.pathname === "/dashboard") {
      void loadCounts()
      void loadChampionActivity()
    }
  }, [location.pathname, loadCounts, loadChampionActivity])

  const refreshDashboard = () => {
    loadModule()
    void loadCounts()
    void loadChampionActivity()
  }

  const addMunicipality = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setFormError("")
    const form = new FormData(event.currentTarget)
    try {
      await api.post("/api/v1/municipalities/", {
        code: String(form.get("code")), name_ar: String(form.get("name_ar")),
        name_fr: String(form.get("name_fr")), name_en: String(form.get("name_en")),
        governorate: "Saïda",
      })
      setShowAddMunicipality(false)
      loadModule()
      void loadCounts()
    } catch {
      setFormError(t("add_municipality_error"))
    } finally {
      setSaving(false)
    }
  }

  const filteredRows = rows.filter((row) =>
    search === "" || JSON.stringify(row).toLowerCase().includes(search.toLowerCase())
  )
  const columns = useMemo(() => filteredRows.length
    ? Array.from(new Set(filteredRows.flatMap((row) => Object.keys(row))))
        .filter((key) => !["id", "municipality_id", "library_id", "created_at", "updated_at"].includes(key))
        .slice(0, 7)
    : [], [filteredRows])
  const columnLabel = (column: string) => t(`column_${column}`, { defaultValue: column.replaceAll("_", " ") })

  const locale = i18n.language === "ar" ? "ar-DZ" : i18n.language === "en" ? "en-US" : "fr-FR"
  const dateLabel = lastRefresh.toLocaleDateString(locale, { day: "2-digit", month: "long", year: "numeric" })
  const timeLabel = lastRefresh.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })

  const countCards: Array<{ key: CountKey; label: string; icon: typeof Building2; color: string }> = [
    { key: "municipalities", label: t("municipalities"), icon: Building2, color: "bg-[#dff5ef] text-[#087b67]" },
    { key: "libraries", label: t("libraries"), icon: BookOpen, color: "bg-[#dfeeff] text-[#1766a4]" },
    { key: "children", label: t("children"), icon: Users, color: "bg-[#fff0d7] text-[#9a6419]" },
    { key: "devices", label: t("devices"), icon: Tablet, color: "bg-[#eee8ff] text-[#6251a7]" },
    { key: "users", label: t("users"), icon: ShieldCheck, color: "bg-[#ffe6e8] text-[#a54853]" },
  ]

  const modules = [
    { path: "/library", title: t("digital_library"), icon: BookOpen, color: "bg-[#dfeeff] text-[#1766a4]", copy: t("library_copy") },
    { path: "/champions", title: t("champions"), icon: Trophy, color: "bg-[#fff0d7] text-[#9a6419]", copy: t("champions_copy") },
    { path: "/elearning", title: t("e_learning"), icon: GraduationCap, color: "bg-[#dff5ef] text-[#087b67]", copy: t("elearning_copy") },
    { path: "/games", title: t("educational_games"), icon: Gamepad2, color: "bg-[#eee8ff] text-[#6251a7]", copy: t("games_copy") },
  ]

  return (
    <div className="mx-auto max-w-[1500px] pb-8">
      {location.pathname === "/dashboard" ? (
        <>
          <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-[#087b67]">{dateLabel}</p>
              <h1 className="text-3xl font-black tracking-tight text-[#15324a] dark:text-slate-100 md:text-4xl">{t("dashboard")}</h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("welcome")}</p>
            </div>
            <button onClick={refreshDashboard} disabled={countsLoading || championsLoading} className="flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#15324a] shadow-sm hover:border-[#087b67] hover:text-[#087b67] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
              <RefreshCw className={`h-4 w-4 ${countsLoading ? "animate-spin" : ""}`} />{t("refresh")}
            </button>
          </header>

          <section className="relative mb-6 overflow-hidden rounded-[24px] bg-[#123d5a] px-6 py-7 text-white shadow-[0_18px_45px_rgba(18,61,90,.16)] md:px-8">
            <div className="absolute -end-10 -top-16 h-52 w-52 rounded-full border-[28px] border-white/[0.04]" />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <div className="mb-3 flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full shadow-[0_0_0_5px_rgba(85,211,177,.12)] ${
                    countsLoading || championsLoading ? "bg-[#d9bb72]" : countsError || championsError ? "bg-[#e89a58]" : "bg-[#55d3b1]"
                  }`} />
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#aee4d6]">
                    {countsLoading || championsLoading ? t("dashboard_loading_status") : countsError || championsError ? t("dashboard_error_status") : t("dashboard_live_status")}
                  </span>
                </div>
                <h2 className="text-2xl font-black md:text-[32px]">SMART KIDS SAÏDA</h2>
                <p className="mt-2 max-w-lg text-sm leading-6 text-slate-200">{t("platform_description")}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.07] px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">{t("last_update")}</p><p className="mt-1 text-lg font-bold">{timeLabel}</p>
              </div>
            </div>
          </section>

          <section className="mb-7 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" aria-label={t("platform_stats")}>
            {countCards.map(({ key, label, icon: Icon, color }) => (
              <article key={key} className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(21,50,74,.05)] transition-colors dark:border-slate-800 dark:bg-slate-900">
                <div className={`mb-5 flex h-10 w-10 items-center justify-center rounded-xl ${color} dark:bg-slate-800`}><Icon className="h-5 w-5" /></div>
                {countErrors[key] && !countsLoading ? (
                  <div className="min-h-[72px]">
                    <p className="text-sm font-black text-amber-700 dark:text-amber-300">{t("unavailable")}</p>
                    <button
                      type="button"
                      onClick={() => void loadCounts()}
                      className="mt-2 inline-flex items-center gap-1 rounded-lg border border-amber-200 px-2 py-1 text-xs font-bold text-amber-800 hover:bg-amber-50 dark:border-amber-900/70 dark:text-amber-300 dark:hover:bg-amber-950/30"
                    >
                      <RefreshCw className="h-3 w-3" />{t("retry")}
                    </button>
                  </div>
                ) : (
                  <p className="text-3xl font-black tracking-tight text-[#15324a] dark:text-slate-100">{countsLoading && counts[key] === null ? "—" : counts[key] ?? "—"}</p>
                )}
                <p className="mt-1 truncate text-sm font-semibold text-slate-500 dark:text-slate-400">{label}</p>
              </article>
            ))}
          </section>

          {countsError && <button onClick={refreshDashboard} className="mb-5 w-full rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-start text-sm font-semibold text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-300">{t("load_error")}</button>}

          <section className="mb-7 grid gap-5 xl:grid-cols-[1.45fr_.85fr]">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)] dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">{t("quick_access")}</p><h2 className="mt-1 mb-4 text-xl font-black text-[#15324a] dark:text-slate-100">{t("today_actions")}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <button onClick={() => navigate("/children")} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-start hover:border-[#087b67] hover:bg-[#f3fbf8] dark:border-slate-700 dark:hover:border-[#087b67] dark:hover:bg-slate-800"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#dff5ef] text-[#087b67]"><UserPlus className="h-5 w-5" /></span><span className="min-w-0 flex-1"><strong className="block text-sm text-[#15324a] dark:text-slate-100">{t("add_child")}</strong><small className="text-slate-500 dark:text-slate-400">{t("create_record")}</small></span><ChevronRight className="h-4 w-4 shrink-0 text-slate-400 rtl:rotate-180" /></button>
                <button onClick={() => setShowAddMunicipality(true)} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-start hover:border-[#087b67] hover:bg-[#f3fbf8] dark:border-slate-700 dark:hover:border-[#087b67] dark:hover:bg-slate-800"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#dfeeff] text-[#1766a4]"><Plus className="h-5 w-5" /></span><span className="min-w-0 flex-1"><strong className="block text-sm text-[#15324a] dark:text-slate-100">{t("new_municipality")}</strong><small className="text-slate-500 dark:text-slate-400">{t("register_municipality")}</small></span><ChevronRight className="h-4 w-4 shrink-0 text-slate-400 rtl:rotate-180" /></button>
                <button onClick={() => navigate("/devices")} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-start hover:border-[#087b67] hover:bg-[#f3fbf8] dark:border-slate-700 dark:hover:border-[#087b67] dark:hover:bg-slate-800"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eee8ff] text-[#6251a7]"><RefreshCw className="h-5 w-5" /></span><span className="min-w-0 flex-1"><strong className="block text-sm text-[#15324a] dark:text-slate-100">{t("sync_devices")}</strong><small className="text-slate-500 dark:text-slate-400">{t("check_connections")}</small></span><ChevronRight className="h-4 w-4 shrink-0 text-slate-400 rtl:rotate-180" /></button>
                <button onClick={() => navigate("/reports")} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-start hover:border-[#087b67] hover:bg-[#f3fbf8] dark:border-slate-700 dark:hover:border-[#087b67] dark:hover:bg-slate-800"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fff0d7] text-[#9a6419]"><BarChart3 className="h-5 w-5" /></span><span className="min-w-0 flex-1"><strong className="block text-sm text-[#15324a] dark:text-slate-100">{t("open_reports")}</strong><small className="text-slate-500 dark:text-slate-400">{t("view_analytics")}</small></span><ChevronRight className="h-4 w-4 shrink-0 text-slate-400 rtl:rotate-180" /></button>
              </div>
            </div>

            <aside className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)] dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">{t("monitoring")}</p><h2 className="mt-1 text-xl font-black text-[#15324a] dark:text-slate-100">{t("champions_highlights")}</h2></div><Trophy className="h-5 w-5 text-[#9a6419]" /></div>
              <div className="space-y-3">
                {championErrors.activeCompetitions && !championsLoading ? (
                  <button onClick={() => void loadChampionActivity()} className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3 text-start text-sm font-semibold text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-300"><span>{t("unavailable")}</span><span className="inline-flex items-center gap-1"><RefreshCw className="h-3.5 w-3.5" />{t("retry")}</span></button>
                ) : (
                  <button onClick={() => navigate("/champions")} className="flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-[#fffaf1] p-3 text-start transition hover:border-[#e6b85c] dark:border-slate-800 dark:bg-slate-800/70">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff0d7] text-[#9a6419] dark:bg-amber-950/50"><Trophy className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1"><strong className="block text-lg text-[#15324a] dark:text-slate-100">{championsLoading ? "—" : championSummary.activeCompetitions ?? "—"}</strong><small className="text-slate-500 dark:text-slate-400">{t("active_competitions")}</small></span><ChevronRight className="h-4 w-4 text-slate-400 rtl:rotate-180" />
                  </button>
                )}
                <div className="grid grid-cols-2 gap-3">
                  {championErrors.teams && !championsLoading ? (
                    <button onClick={() => void loadChampionActivity()} className="rounded-xl border border-amber-200 p-3 text-start text-xs font-bold text-amber-800 dark:border-amber-900/70 dark:text-amber-300"><span className="block">{t("registered_teams")}</span><span className="mt-1 block">{t("unavailable")} · {t("retry")}</span></button>
                  ) : (
                    <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800"><p className="text-xl font-black text-[#15324a] dark:text-slate-100">{championsLoading ? "—" : championSummary.teams ?? "—"}</p><p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{t("registered_teams")}</p></div>
                  )}
                  {championErrors.sessions && !championsLoading ? (
                    <button onClick={() => void loadChampionActivity()} className="rounded-xl border border-amber-200 p-3 text-start text-xs font-bold text-amber-800 dark:border-amber-900/70 dark:text-amber-300"><span className="block">{t("learning_sessions")}</span><span className="mt-1 block">{t("unavailable")} · {t("retry")}</span></button>
                  ) : (
                    <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800"><p className="text-xl font-black text-[#15324a] dark:text-slate-100">{championsLoading ? "—" : championSummary.sessions ?? "—"}</p><p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{t("learning_sessions")}</p></div>
                  )}
                </div>
                {championSummary.sessions !== null && championSummary.sessions > 0 && (
                  championErrors.validatedSessions && !championsLoading ? (
                    <button onClick={() => void loadChampionActivity()} className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs font-bold text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-300"><span>{t("validated_sessions")}</span><span>{t("unavailable")} · {t("retry")}</span></button>
                  ) : (
                    <div className="flex items-center justify-between rounded-xl bg-[#f1f7f5] px-3 py-3 text-xs text-[#087b67] dark:bg-emerald-950/30 dark:text-emerald-300"><span>{t("validated_sessions")}</span><strong>{championSummary.validatedSessions ?? 0}</strong></div>
                  )
                )}
              </div>
              <div className={`mt-5 flex items-center gap-2 rounded-xl px-3 py-3 text-xs font-bold ${
                countsError || championsError
                  ? "bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                  : "bg-[#f1f7f5] text-[#087b67] dark:bg-emerald-950/30 dark:text-emerald-300"
              }`}><HeartPulse className="h-4 w-4" />{countsLoading || championsLoading ? t("dashboard_loading_status") : countsError || championsError ? t("dashboard_error_status") : t("platform_healthy")}</div>
            </aside>
          </section>

          <section>
            <div className="mb-4"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">{t("modules")}</p><h2 className="mt-1 text-xl font-black text-[#15324a] dark:text-slate-100">{t("educational_spaces")}</h2></div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {modules.map(({ path, title, icon: Icon, color, copy }) => (
                <button key={path} onClick={() => navigate(path)} className="rounded-2xl border border-slate-200/80 bg-white p-5 text-start shadow-[0_8px_24px_rgba(21,50,74,.04)] transition hover:-translate-y-1 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
                  <span className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl ${color} dark:bg-slate-800`}><Icon className="h-5 w-5" /></span><h3 className="font-black text-[#15324a] dark:text-slate-100">{title}</h3><p className="mt-1 min-h-10 text-sm leading-5 text-slate-500 dark:text-slate-400">{copy}</p><span className="mt-4 flex items-center gap-1 text-xs font-bold text-[#087b67]">{t("open")} <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" /></span>
                </button>
              ))}
            </div>
          </section>
        </>
      ) : (
        <>
          {location.pathname === "/elearning" ? (
            <ELearningWorkspace />
          ) : location.pathname === "/champions" ? (
            <ChampionsWorkspace />
          ) : (
            <>
          <header className="mb-6 flex items-center justify-between"><div><h1 className="text-3xl font-black tracking-tight text-[#15324a] dark:text-slate-100">{moduleTitle}</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("welcome")}</p></div><span className="hidden items-center gap-2 rounded-full bg-[#e8f7f2] px-3 py-2 text-xs font-bold text-[#087b67] md:flex dark:bg-emerald-950/40 dark:text-emerald-300"><span className="h-2 w-2 rounded-full bg-[#18a886]" />{t("online_mode")}</span></header>
          {module.endpoint ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(21,50,74,.05)] dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4 dark:border-slate-800">
                <h2 className="mr-auto font-black text-[#15324a] dark:text-slate-100">{t("neon_data")}</h2>
                {module.endpoint !== "/api/v1/reports/summary" && <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200" />}
                <button onClick={loadModule} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />{t("refresh")}</button>
                {location.pathname === "/municipalities" && <button onClick={() => setShowAddMunicipality(true)} className="flex items-center gap-2 rounded-xl bg-[#087b67] px-3 py-2 text-sm font-bold text-white"><Plus className="h-4 w-4" />{t("add")}</button>}
              </div>
              {loading ? (
                <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">{t("data_loading")}</div>
              ) : moduleError ? (
                <div className="p-10 text-center">
                  <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">{t("module_load_error")}</p>
                  <button onClick={loadModule} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-300"><RefreshCw className="h-4 w-4" />{t("retry")}</button>
                </div>
              ) : rows.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">{t("no_saved_data")}</div>
              ) : filteredRows.length ? (
                <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 dark:bg-slate-800"><tr>{columns.map((column) => <th key={column} className="px-4 py-3 text-start font-bold text-slate-600 dark:text-slate-300">{columnLabel(column)}</th>)}</tr></thead><tbody>{filteredRows.map((row, index) => <tr key={index} className="border-t border-slate-100 dark:border-slate-800">{columns.map((column) => <td key={column} className="px-4 py-3 text-slate-700 dark:text-slate-200">{displayValue(row[column])}</td>)}</tr>)}</tbody></table></div>
              ) : (
                <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">{t("no_results")}</div>
              )}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">{[t("overview_card"), t("recent_activity"), t("settings")].map((item) => <div key={item} className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"><h2 className="font-black text-[#15324a] dark:text-slate-100">{item}</h2><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("welcome")}</p></div>)}</div>
          )}
            </>
          )}
        </>
      )}

      {showAddMunicipality && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/40 p-4 backdrop-blur-sm">
          <form onSubmit={addMunicipality} className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <h2 className="mb-4 text-lg font-black text-[#15324a] dark:text-slate-100">{t("new_municipality")}</h2>
            {formError && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{formError}</p>}
            <div className="grid gap-4 md:grid-cols-2">
              <input name="code" required placeholder={t("municipality_code_example")} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /><input name="name_ar" required placeholder={t("arabic_name")} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /><input name="name_fr" required placeholder={t("french_name")} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /><input name="name_en" required placeholder={t("english_name")} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" />
            </div>
            <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setShowAddMunicipality(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200">{t("cancel")}</button><button disabled={saving} className="rounded-xl bg-[#087b67] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? t("saving") : t("add")}</button></div>
          </form>
        </div>
      )}
    </div>
  )
}
