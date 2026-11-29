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

type RecordRow = Record<string, unknown>
type CountKey = "municipalities" | "libraries" | "children" | "devices" | "users"

const MODULES: Record<string, { title: string; endpoint?: string; description: string }> = {
  "/dashboard": { title: "Tableau de bord", description: "Vue globale de la plateforme" },
  "/library": { title: "Bibliothèque numérique", endpoint: "/api/v1/libraries", description: "Gérer les bibliothèques et les ressources numériques" },
  "/elearning": { title: "Apprentissage en ligne", description: "Cours, parcours pédagogiques et suivi des apprenants" },
  "/games": { title: "Jeux éducatifs", description: "Activités ludiques, scores et progression" },
  "/champions": { title: "SMART KIDS CHAMPIONS", description: "Compétitions, équipes, questions et classements" },
  "/virtual": { title: "Classes virtuelles", description: "Sessions en ligne, conférences et participation" },
  "/children": { title: "Gestion des enfants", endpoint: "/api/v1/children", description: "Dossiers, inscriptions et parcours des enfants" },
  "/municipalities": { title: "Municipalités", endpoint: "/api/v1/municipalities", description: "Gestion des communes participantes" },
  "/devices": { title: "Appareils", endpoint: "/api/v1/devices", description: "Tablettes, activation et état de synchronisation" },
  "/reports": { title: "Rapports", endpoint: "/api/v1/reports/summary", description: "Statistiques, exports et analyses" },
  "/admin": { title: "Administration", endpoint: "/api/v1/users", description: "Utilisateurs, rôles et permissions" },
}

function displayValue(value: unknown) {
  if (value == null) return "-"
  if (typeof value === "boolean") return value ? "Oui" : "Non"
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
  return [object as RecordRow]
}

function extractCount(data: unknown, rows: RecordRow[]): number {
  if (!data || typeof data !== "object") return rows.length
  const object = data as Record<string, unknown>
  for (const key of ["count", "total", "total_count"]) {
    if (typeof object[key] === "number") return object[key]
  }
  return rows.length
}

export default function ModuleWorkspace() {
  const location = useLocation()
  const navigate = useNavigate()
  const { i18n, t } = useTranslation()
  const module = MODULES[location.pathname] ?? MODULES["/dashboard"]
  const [rows, setRows] = useState<RecordRow[]>([])
  const [counts, setCounts] = useState<Record<CountKey, number | null>>({
    municipalities: null, libraries: null, children: null, devices: null, users: null,
  })
  const [loading, setLoading] = useState(false)
  const [countsLoading, setCountsLoading] = useState(true)
  const [countsError, setCountsError] = useState(false)
  const [lastRefresh, setLastRefresh] = useState(new Date())
  const [search, setSearch] = useState("")
  const [showAddMunicipality, setShowAddMunicipality] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")

  const loadModule = useCallback(() => {
    setLoading(true)
    if (!module.endpoint) {
      setRows([])
      setLoading(false)
      return
    }
    api.get(module.endpoint)
      .then((response) => setRows(extractRows(response.data)))
      .catch(() => setRows([]))
      .finally(() => setLoading(false))
  }, [module.endpoint])

  const loadCounts = useCallback(async () => {
    setCountsLoading(true)
    setCountsError(false)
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
    let hasFailure = false
    results.forEach((result, index) => {
      const key = endpoints[index][0]
      if (result.status === "fulfilled") {
        const resultRows = extractRows(result.value.data)
        nextCounts[key] = extractCount(result.value.data, resultRows)
      } else {
        hasFailure = true
      }
    })
    setCounts(nextCounts)
    setCountsError(hasFailure)
    setCountsLoading(false)
    setLastRefresh(new Date())
  }, [])

  useEffect(() => { loadModule() }, [loadModule])
  useEffect(() => {
    if (location.pathname === "/dashboard") void loadCounts()
  }, [location.pathname, loadCounts])

  const refreshDashboard = () => {
    loadModule()
    void loadCounts()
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
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { detail?: string } } }
      setFormError(axiosError.response?.data?.detail ?? "Impossible d’ajouter la municipalité.")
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
    { path: "/library", title: t("digital_library"), icon: BookOpen, color: "bg-[#dfeeff] text-[#1766a4]", copy: "Gérer les contenus et les lectures" },
    { path: "/champions", title: t("champions"), icon: Trophy, color: "bg-[#fff0d7] text-[#9a6419]", copy: "Suivre les concours et classements" },
    { path: "/elearning", title: t("e_learning"), icon: GraduationCap, color: "bg-[#dff5ef] text-[#087b67]", copy: "Animer les parcours pédagogiques" },
    { path: "/games", title: t("educational_games"), icon: Gamepad2, color: "bg-[#eee8ff] text-[#6251a7]", copy: "Découvrir les activités ludiques" },
  ]

  return (
    <div className="mx-auto max-w-[1500px] pb-8">
      {location.pathname === "/dashboard" ? (
        <>
          <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-[#087b67]">{dateLabel}</p>
              <h1 className="text-3xl font-black tracking-tight text-[#15324a] md:text-4xl">{t("dashboard")}</h1>
              <p className="mt-2 text-sm text-slate-500">{t("welcome")}</p>
            </div>
            <button onClick={refreshDashboard} disabled={countsLoading} className="flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#15324a] shadow-sm hover:border-[#087b67] hover:text-[#087b67] disabled:opacity-60">
              <RefreshCw className={`h-4 w-4 ${countsLoading ? "animate-spin" : ""}`} />Actualiser
            </button>
          </header>

          <section className="relative mb-6 overflow-hidden rounded-[24px] bg-[#123d5a] px-6 py-7 text-white shadow-[0_18px_45px_rgba(18,61,90,.16)] md:px-8">
            <div className="absolute -end-10 -top-16 h-52 w-52 rounded-full border-[28px] border-white/[0.04]" />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <div className="mb-3 flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#55d3b1] shadow-[0_0_0_5px_rgba(85,211,177,.12)]" /><span className="text-xs font-bold uppercase tracking-[0.16em] text-[#aee4d6]">{t("online_mode")}</span></div>
                <h2 className="text-2xl font-black md:text-[32px]">SMART KIDS SAÏDA</h2>
                <p className="mt-2 max-w-lg text-sm leading-6 text-slate-200">La bibliothèque numérique au cœur des apprentissages, des talents et des communautés.</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.07] px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">Dernière mise à jour</p><p className="mt-1 text-lg font-bold">{timeLabel}</p>
              </div>
            </div>
          </section>

          <section className="mb-7 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" aria-label="Statistiques plateforme">
            {countCards.map(({ key, label, icon: Icon, color }) => (
              <article key={key} className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(21,50,74,.05)]">
                <div className={`mb-5 flex h-10 w-10 items-center justify-center rounded-xl ${color}`}><Icon className="h-5 w-5" /></div>
                <p className="text-3xl font-black tracking-tight text-[#15324a]">{countsLoading && counts[key] === null ? "—" : counts[key] ?? "—"}</p>
                <p className="mt-1 truncate text-sm font-semibold text-slate-500">{label}</p>
              </article>
            ))}
          </section>

          {countsError && <button onClick={refreshDashboard} className="mb-5 w-full rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm font-semibold text-amber-800">Certaines données Neon n'ont pas pu être chargées. Appuyez pour réessayer.</button>}

          <section className="mb-7 grid gap-5 xl:grid-cols-[1.45fr_.85fr]">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)]">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">Accès rapide</p><h2 className="mt-1 mb-4 text-xl font-black text-[#15324a]">Actions du jour</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <button onClick={() => navigate("/children")} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left hover:border-[#087b67] hover:bg-[#f3fbf8]"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#dff5ef] text-[#087b67]"><UserPlus className="h-5 w-5" /></span><span className="min-w-0 flex-1"><strong className="block text-sm text-[#15324a]">Ajouter un enfant</strong><small className="text-slate-500">Créer un dossier</small></span><ChevronRight className="h-4 w-4 text-slate-400" /></button>
                <button onClick={() => setShowAddMunicipality(true)} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left hover:border-[#087b67] hover:bg-[#f3fbf8]"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#dfeeff] text-[#1766a4]"><Plus className="h-5 w-5" /></span><span className="min-w-0 flex-1"><strong className="block text-sm text-[#15324a]">Nouvelle municipalité</strong><small className="text-slate-500">Enregistrer une commune</small></span><ChevronRight className="h-4 w-4 text-slate-400" /></button>
                <button onClick={() => navigate("/devices")} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left hover:border-[#087b67] hover:bg-[#f3fbf8]"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eee8ff] text-[#6251a7]"><RefreshCw className="h-5 w-5" /></span><span className="min-w-0 flex-1"><strong className="block text-sm text-[#15324a]">Synchroniser les appareils</strong><small className="text-slate-500">Vérifier les connexions</small></span><ChevronRight className="h-4 w-4 text-slate-400" /></button>
                <button onClick={() => navigate("/reports")} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left hover:border-[#087b67] hover:bg-[#f3fbf8]"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fff0d7] text-[#9a6419]"><BarChart3 className="h-5 w-5" /></span><span className="min-w-0 flex-1"><strong className="block text-sm text-[#15324a]">Ouvrir les rapports</strong><small className="text-slate-500">Consulter les analyses</small></span><ChevronRight className="h-4 w-4 text-slate-400" /></button>
              </div>
            </div>

            <aside className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)]">
              <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">Surveillance</p><h2 className="mt-1 text-xl font-black text-[#15324a]">Activité plateforme</h2></div><Activity className="h-5 w-5 text-[#087b67]" /></div>
              <div className="space-y-4">
                <div className="flex gap-3"><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#18a886]" /><div><p className="text-sm font-bold text-[#15324a]">API Neon opérationnelle</p><p className="mt-0.5 text-xs text-slate-500">Données mises à jour à {timeLabel}</p></div></div>
                <div className="flex gap-3"><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#1766a4]" /><div><p className="text-sm font-bold text-[#15324a]">{counts.children ?? "—"} dossiers d'enfants</p><p className="mt-0.5 text-xs text-slate-500">Accès actif selon la base centrale</p></div></div>
                <div className="flex gap-3"><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#9a6419]" /><div><p className="text-sm font-bold text-[#15324a]">{counts.devices ?? "—"} appareils enregistrés</p><p className="mt-0.5 text-xs text-slate-500">Parc matériel connecté</p></div></div>
              </div>
              <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#f1f7f5] px-3 py-3 text-xs font-bold text-[#087b67]"><HeartPulse className="h-4 w-4" />Plateforme saine</div>
            </aside>
          </section>

          <section>
            <div className="mb-4"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">Modules</p><h2 className="mt-1 text-xl font-black text-[#15324a]">Espaces pédagogiques</h2></div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {modules.map(({ path, title, icon: Icon, color, copy }) => (
                <button key={path} onClick={() => navigate(path)} className="rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-[0_8px_24px_rgba(21,50,74,.04)] transition hover:-translate-y-1 hover:border-slate-300">
                  <span className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl ${color}`}><Icon className="h-5 w-5" /></span><h3 className="font-black text-[#15324a]">{title}</h3><p className="mt-1 min-h-10 text-sm leading-5 text-slate-500">{copy}</p><span className="mt-4 flex items-center gap-1 text-xs font-bold text-[#087b67]">Ouvrir <ChevronRight className="h-3.5 w-3.5" /></span>
                </button>
              ))}
            </div>
          </section>
        </>
      ) : (
        <>
          {location.pathname === "/champions" ? (
            <ChampionsWorkspace />
          ) : (
            <>
          <header className="mb-6 flex items-center justify-between"><div><h1 className="text-3xl font-black tracking-tight text-[#15324a]">{module.title}</h1><p className="mt-2 text-sm text-slate-500">{module.description}</p></div><span className="hidden items-center gap-2 rounded-full bg-[#e8f7f2] px-3 py-2 text-xs font-bold text-[#087b67] md:flex"><span className="h-2 w-2 rounded-full bg-[#18a886]" />En ligne</span></header>
          {module.endpoint ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(21,50,74,.05)]">
              <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
                <h2 className="mr-auto font-black text-[#15324a]">Données Neon</h2>
                {module.endpoint !== "/api/v1/reports/summary" && <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />}
                <button onClick={loadModule} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />Actualiser</button>
                {location.pathname === "/municipalities" && <button onClick={() => setShowAddMunicipality(true)} className="flex items-center gap-2 rounded-xl bg-[#087b67] px-3 py-2 text-sm font-bold text-white"><Plus className="h-4 w-4" />{t("add")}</button>}
              </div>
              {loading ? <div className="p-10 text-center text-sm text-slate-500">Chargement des données...</div> : filteredRows.length ? (
                <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50"><tr>{columns.map((column) => <th key={column} className="px-4 py-3 text-left font-bold text-slate-600">{column}</th>)}</tr></thead><tbody>{filteredRows.map((row, index) => <tr key={index} className="border-t border-slate-100">{columns.map((column) => <td key={column} className="px-4 py-3 text-slate-700">{displayValue(row[column])}</td>)}</tr>)}</tbody></table></div>
              ) : <div className="p-10 text-center text-sm text-slate-500">Aucune donnée enregistrée pour le moment.</div>}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">{["Vue d’ensemble", "Activité récente", "Paramètres"].map((item) => <div key={item} className="rounded-2xl border border-slate-200/80 bg-white p-6"><h2 className="font-black text-[#15324a]">{item}</h2><p className="mt-2 text-sm text-slate-500">{module.description}</p></div>)}</div>
          )}
            </>
          )}
        </>
      )}

      {showAddMunicipality && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/40 p-4 backdrop-blur-sm">
          <form onSubmit={addMunicipality} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="mb-4 text-lg font-black text-[#15324a]">Nouvelle municipalité</h2>
            {formError && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
            <div className="grid gap-4 md:grid-cols-2">
              <input name="code" required placeholder="Code (ex. COM-06)" className="rounded-xl border border-slate-300 px-3 py-2" /><input name="name_ar" required placeholder="Nom arabe" className="rounded-xl border border-slate-300 px-3 py-2" /><input name="name_fr" required placeholder="Nom français" className="rounded-xl border border-slate-300 px-3 py-2" /><input name="name_en" required placeholder="Nom anglais" className="rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setShowAddMunicipality(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold">{t("cancel")}</button><button disabled={saving} className="rounded-xl bg-[#087b67] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? "Enregistrement..." : t("add")}</button></div>
          </form>
        </div>
      )}
    </div>
  )
}
