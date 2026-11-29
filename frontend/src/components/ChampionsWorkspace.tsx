import { useCallback, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import {
  Award,
  CalendarDays,
  ChevronRight,
  Medal,
  RefreshCw,
  Trophy,
  Users,
} from "lucide-react"
import api, { getStoredUser } from "@/services/api"

type Competition = {
  id: string
  competition_code: string
  title_ar: string
  title_fr: string
  title_en: string
  description_fr?: string
  starts_at: string
  ends_at: string
  is_published: boolean
  is_active: boolean
}

type Team = {
  id: string
  team_code: string
  name_ar: string
  name_fr: string
  name_en: string
  municipality_id: string
  is_eligible: boolean
  is_active: boolean
}

type TeamRanking = {
  id: string
  competition_id: string
  team_id: string
  total_score: number
  rank_position: number
  is_eligible: boolean
}

type MunicipalRanking = {
  id: string
  competition_id: string
  municipality_id: string
  total_team_score: number
  eligible_team_count: number
  average_score: number
  rank_position: number
}

type Subject = {
  id: string
  code: string
  name_ar: string
  name_fr: string
  name_en: string
}

type AgeCategory = {
  id: string
  code: string
  name_ar: string
  name_fr: string
  name_en: string
  min_age: number
  max_age: number
}

type CompetitionFormat = {
  code: string
  name_ar: string
  name_fr: string
  name_en: string
  description_fr: string
  config: Record<string, unknown>
}

type CompetitionCategory = {
  id: string
  competition_id: string
  age_category_id: string
  subject_id: string
  max_questions: number
  time_limit_minutes?: number
  weight: number
  format_code: string
  format_config?: Record<string, unknown>
  is_active?: boolean
}

type CompetitionSession = {
  id: string
  session_code: string
  competition_id: string
  team_id: string
  device_id: string
  quiz_id?: string | null
  package_version?: string | null
  started_at: string
  ended_at?: string | null
  event_sequence_number: number
  answers_payload?: Record<string, unknown> | null
  sync_status: string
  is_validated: boolean
  validation_notes?: string | null
  created_at?: string
  updated_at?: string | null
}

type ChampionReward = {
  id: string
  code: string
  name_ar: string
  name_fr: string
  name_en: string
  description_ar?: string | null
  description_fr?: string | null
  description_en?: string | null
  reward_type: string
  level: string
  image_url?: string | null
  is_active: boolean
  created_at?: string
}

type ChampionCertificate = {
  id: string
  certificate_code: string
  recipient_type: string
  recipient_id: string
  reward_id?: string | null
  competition_id: string
  title_ar: string
  title_fr: string
  title_en: string
  pdf_url?: string | null
  issued_at: string
  is_active: boolean
  created_at?: string
}

type Tab = "overview" | "competitions" | "teams" | "rankings" | "sessions" | "rewards"

export default function ChampionsWorkspace() {
  const { i18n, t } = useTranslation()
  const [tab, setTab] = useState<Tab>("overview")
  const [competitions, setCompetitions] = useState<Competition[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [municipalities, setMunicipalities] = useState<Record<string, unknown>[]>([])
  const [teamRankings, setTeamRankings] = useState<TeamRanking[]>([])
  const [municipalRankings, setMunicipalRankings] = useState<MunicipalRanking[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [ageCategories, setAgeCategories] = useState<AgeCategory[]>([])
  const [formats, setFormats] = useState<CompetitionFormat[]>([])
  const [categories, setCategories] = useState<CompetitionCategory[]>([])
  const [sessions, setSessions] = useState<CompetitionSession[]>([])
  const [rewards, setRewards] = useState<ChampionReward[]>([])
  const [certificates, setCertificates] = useState<ChampionCertificate[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [rewardsLoading, setRewardsLoading] = useState(true)
  const [certificatesLoading, setCertificatesLoading] = useState(true)
  const [sessionsError, setSessionsError] = useState("")
  const [rewardsError, setRewardsError] = useState("")
  const [certificatesError, setCertificatesError] = useState("")
  const [showCategoryForm, setShowCategoryForm] = useState(false)
  const [savingCategory, setSavingCategory] = useState(false)
  const [selectedCompetitionId, setSelectedCompetitionId] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [computing, setComputing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    setSessionsLoading(true)
    setRewardsLoading(true)
    setCertificatesLoading(true)
    setSessionsError("")
    setRewardsError("")
    setCertificatesError("")
    const results = await Promise.allSettled([
      api.get("/api/v1/champions/"),
      api.get("/api/v1/champions/teams"),
      api.get("/api/v1/municipalities"),
      api.get("/api/v1/champions/rankings/teams"),
      api.get("/api/v1/champions/rankings/municipalities"),
      api.get("/api/v1/champions/subjects"),
      api.get("/api/v1/champions/formats"),
      api.get("/api/v1/champions/age-categories"),
      api.get("/api/v1/champions/sessions"),
      api.get("/api/v1/champions/rewards"),
      api.get("/api/v1/champions/certificates"),
    ])

    if (results.some((result) => result.status === "rejected")) {
      setError(t("competition_load_error"))
    }

    if (results[0].status === "fulfilled") setCompetitions(Array.isArray(results[0].value.data) ? results[0].value.data : [])
    if (results[1].status === "fulfilled") setTeams(Array.isArray(results[1].value.data) ? results[1].value.data : [])
    if (results[2].status === "fulfilled") setMunicipalities(Array.isArray(results[2].value.data) ? results[2].value.data : [])
    if (results[3].status === "fulfilled") setTeamRankings(Array.isArray(results[3].value.data) ? results[3].value.data : [])
    if (results[4].status === "fulfilled") setMunicipalRankings(Array.isArray(results[4].value.data) ? results[4].value.data : [])
    if (results[5].status === "fulfilled") setSubjects(Array.isArray(results[5].value.data) ? results[5].value.data : [])
    if (results[6].status === "fulfilled") setFormats(Array.isArray(results[6].value.data) ? results[6].value.data : [])
    if (results[7].status === "fulfilled") setAgeCategories(Array.isArray(results[7].value.data) ? results[7].value.data : [])
    if (results[8].status === "fulfilled") setSessions(Array.isArray(results[8].value.data) ? results[8].value.data as CompetitionSession[] : [])
    else setSessionsError(t("sessions_load_error"))
    if (results[9].status === "fulfilled") setRewards(Array.isArray(results[9].value.data) ? results[9].value.data as ChampionReward[] : [])
    else setRewardsError(t("rewards_load_error"))
    if (results[10].status === "fulfilled") setCertificates(Array.isArray(results[10].value.data) ? results[10].value.data as ChampionCertificate[] : [])
    else setCertificatesError(t("certificates_load_error"))

    setSessionsLoading(false)
    setRewardsLoading(false)
    setCertificatesLoading(false)
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!selectedCompetitionId && competitions.length) {
      setSelectedCompetitionId(competitions[0].id)
    }
  }, [competitions, selectedCompetitionId])

  useEffect(() => {
    if (!selectedCompetitionId) {
      setCategories([])
      return
    }
    api.get(`/api/v1/champions/${selectedCompetitionId}/categories`)
      .then((response) => setCategories(Array.isArray(response.data) ? response.data : []))
      .catch(() => setCategories([]))
  }, [selectedCompetitionId])

  const localizedName = (row: { name_ar: string; name_fr: string; name_en: string }) =>
    i18n.language === "ar" ? row.name_ar : i18n.language === "en" ? row.name_en : row.name_fr

  const localizedCompetitionTitle = (row: Competition) =>
    i18n.language === "ar" ? row.title_ar : i18n.language === "en" ? row.title_en : row.title_fr

  const localizedSubject = (row: Subject) =>
    i18n.language === "ar" ? row.name_ar : i18n.language === "en" ? row.name_en : row.name_fr

  const localizedFormat = (row: CompetitionFormat) =>
    i18n.language === "ar" ? row.name_ar : i18n.language === "en" ? row.name_en : row.name_fr

  const localizedAgeCategory = (row: AgeCategory) =>
    i18n.language === "ar" ? row.name_ar : i18n.language === "en" ? row.name_en : row.name_fr

  const localizedReward = (row: ChampionReward) =>
    i18n.language === "ar" ? row.name_ar : i18n.language === "en" ? row.name_en : row.name_fr

  const localizedRewardDescription = (row: ChampionReward) =>
    i18n.language === "ar" ? row.description_ar : i18n.language === "en" ? row.description_en : row.description_fr

  const localizedCertificate = (row: ChampionCertificate) =>
    i18n.language === "ar" ? row.title_ar : i18n.language === "en" ? row.title_en : row.title_fr

  const municipalityName = (id: string) => {
    const municipality = municipalities.find((item) => item.id === id)
    if (!municipality) return id.slice(0, 8)
    const lang = i18n.language
    return String(municipality[`name_${lang}`] ?? municipality.name_fr ?? municipality.name_ar ?? id.slice(0, 8))
  }

  const selectedCompetition = competitions.find((item) => item.id === selectedCompetitionId)
  const filteredTeamRankings = useMemo(
    () => teamRankings.filter((item) => !selectedCompetitionId || item.competition_id === selectedCompetitionId),
    [teamRankings, selectedCompetitionId],
  )
  const filteredMunicipalRankings = useMemo(
    () => municipalRankings.filter((item) => !selectedCompetitionId || item.competition_id === selectedCompetitionId),
    [municipalRankings, selectedCompetitionId],
  )
  const filteredSessions = useMemo(
    () => sessions.filter((item) => !selectedCompetitionId || item.competition_id === selectedCompetitionId),
    [sessions, selectedCompetitionId],
  )
  const filteredCertificates = useMemo(
    () => certificates.filter((item) => !selectedCompetitionId || item.competition_id === selectedCompetitionId),
    [certificates, selectedCompetitionId],
  )
  const formatProgress = useMemo(() => {
    const selectedCategories = categories.filter((item) => item.is_active !== false)
    return formats.map((format) => {
      const configuredCount = selectedCategories.filter((item) => item.format_code === format.code).length
      const percentage = selectedCategories.length ? Math.round((configuredCount / selectedCategories.length) * 100) : 0
      return { format, configuredCount, percentage }
    })
  }, [formats, categories])

  const computeRankings = async () => {
    if (!selectedCompetitionId) return
    setComputing(true)
    setError("")
    try {
      await api.post(`/api/v1/champions/rankings/compute/${selectedCompetitionId}`)
      await load()
    } catch {
      setError(t("ranking_permission_error"))
    } finally {
      setComputing(false)
    }
  }

  const addCategory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedCompetitionId) return
    setSavingCategory(true)
    setError("")
    const form = new FormData(event.currentTarget)
    const formatCode = String(form.get("format_code"))
    const format = formats.find((item) => item.code === formatCode)
    try {
      await api.post(`/api/v1/champions/${selectedCompetitionId}/categories`, {
        competition_id: selectedCompetitionId,
        age_category_id: String(form.get("age_category_id")),
        subject_id: String(form.get("subject_id")),
        max_questions: Number(form.get("max_questions")),
        time_limit_minutes: Number(form.get("time_limit_minutes")) || null,
        weight: Number(form.get("weight")),
        format_code: formatCode,
        format_config: format?.config ?? {},
        is_active: true,
      })
      setShowCategoryForm(false)
      const response = await api.get(`/api/v1/champions/${selectedCompetitionId}/categories`)
      setCategories(Array.isArray(response.data) ? response.data : [])
    } catch {
      setError(t("challenge_add_error"))
    } finally {
      setSavingCategory(false)
    }
  }

  const current = selectedCompetition
  const locale = i18n.language === "ar" ? "ar-DZ" : i18n.language === "en" ? "en-US" : "fr-FR"
  const formatDate = (date: string) => {
    const parsed = new Date(date)
    return Number.isNaN(parsed.getTime())
      ? t("date_unavailable")
      : new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", year: "numeric" }).format(parsed)
  }
  const formatDateTime = (date: string) => {
    const parsed = new Date(date)
    return Number.isNaN(parsed.getTime())
      ? t("date_unavailable")
      : new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(parsed)
  }

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "overview", label: t("overview") },
    { id: "competitions", label: t("competition") },
    { id: "teams", label: t("team") },
    { id: "rankings", label: t("rankings") },
    { id: "sessions", label: t("sessions") },
    { id: "rewards", label: t("rewards") },
  ]

  const storedUser = getStoredUser()
  const canCompute = storedUser?.is_superuser === true

  return (
    <div>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-[#087b67]">{t("excellence_competition")}</p>
          <h1 className="text-3xl font-black tracking-tight text-[#15324a] md:text-4xl">{t("champions")}</h1>
          <p className="mt-2 text-sm text-slate-500">{t("champions_description")}</p>
        </div>
        <button onClick={() => void load()} disabled={loading} className="flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#15324a] shadow-sm hover:border-[#087b67] hover:text-[#087b67] disabled:opacity-60">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />{t("refresh")}
        </button>
      </header>

      {error && <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">{error}</div>}

      {competitions.length > 0 && (
        <section className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(21,50,74,.05)] sm:flex-row sm:items-center">
          <label className="text-sm font-bold text-[#15324a]">{t("competition")}</label>
          <select value={selectedCompetitionId} onChange={(event) => setSelectedCompetitionId(event.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700">
            {competitions.map((competition) => <option key={competition.id} value={competition.id}>{localizedCompetitionTitle(competition)}</option>)}
          </select>
          {current && <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${current.is_published ? "bg-[#e8f7f2] text-[#087b67]" : "bg-slate-100 text-slate-600"}`}>{current.is_published ? t("published") : t("draft")}</span>}
        </section>
      )}

      <div className="mb-6 flex gap-2 overflow-x-auto border-b border-slate-200">
        {tabs.map((item) => (
          <button key={item.id} onClick={() => setTab(item.id)} className={`shrink-0 border-b-2 px-4 py-3 text-sm font-bold transition ${tab === item.id ? "border-[#087b67] text-[#087b67]" : "border-transparent text-slate-500 hover:text-slate-800"}`}>{item.label}</button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center text-sm text-slate-500">{t("data_loading")}</div>
      ) : (
        <>
          {tab === "overview" && (
            <>
              <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  { label: t("competitions"), value: competitions.length, icon: Trophy, color: "bg-[#fff0d7] text-[#9a6419]" },
                  { label: t("teams"), value: teams.length, icon: Users, color: "bg-[#dfeeff] text-[#1766a4]" },
                  { label: t("ranked_municipalities"), value: filteredMunicipalRankings.length, icon: Medal, color: "bg-[#dff5ef] text-[#087b67]" },
                  { label: t("ranked_teams"), value: filteredTeamRankings.length, icon: Award, color: "bg-[#eee8ff] text-[#6251a7]" },
                ].map(({ label, value, icon: Icon, color }) => (
                  <article key={label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(21,50,74,.05)]">
                    <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${color}`}><Icon className="h-5 w-5" /></div>
                    <p className="text-3xl font-black text-[#15324a]">{value}</p>
                    <p className="mt-1 text-sm font-semibold text-slate-500">{label}</p>
                  </article>
                ))}
              </section>

              <section className="mb-6 grid gap-5 xl:grid-cols-2">
                <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)]">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">{t("challenges")}</p>
                  <h2 className="mt-1 font-black text-[#15324a]">{t("available_categories")}</h2>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {subjects.slice(0, 6).map((subject) => (
                      <div key={subject.id} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-3">
                        <p className="text-sm font-bold text-[#15324a]">{localizedSubject(subject)}</p>
                        <p className="mt-1 text-xs uppercase text-slate-400">{subject.code}</p>
                      </div>
                    ))}
                  </div>
                </article>

                <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)]">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">{t("dynamic_formats")}</p>
                  <h2 className="mt-1 font-black text-[#15324a]">{t("game_experience")}</h2>
                  {formatProgress.length ? (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {formatProgress.map(({ format, configuredCount, percentage }) => (
                        <div key={format.code} className="rounded-xl border border-slate-100 bg-[#f7faf9] p-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-black text-[#15324a]">{localizedFormat(format)}</p>
                              <p className="mt-1 text-xs text-slate-500">{configuredCount} {t("challenge_configured")}</p>
                            </div>
                            <span className="text-xs font-black text-[#087b67]">{percentage}%</span>
                          </div>
                          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                            <div className="h-full rounded-full bg-[#087b67] transition-[width]" style={{ width: `${percentage}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-5 text-sm text-slate-500">{t("no_dynamic_format")}</p>
                  )}
                </article>
              </section>

              <section className="grid gap-5 lg:grid-cols-[1.3fr_.7fr]">
                <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-[#123d5a] text-white shadow-[0_18px_45px_rgba(18,61,90,.16)]">
                  <div className="p-6">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#aee4d6]">{t("current_competition")}</p>
                    <h2 className="mt-2 text-2xl font-black">{current ? localizedCompetitionTitle(current) : t("no_competition")}</h2>
                    {current && <p className="mt-3 flex items-center gap-2 text-sm text-slate-200"><CalendarDays className="h-4 w-4" />{formatDate(current.starts_at)} – {formatDate(current.ends_at)}</p>}
                  </div>
                  {current && <div className="border-t border-white/10 bg-white/[0.05] px-6 py-4 text-sm text-slate-200">{t("champions_description")}</div>}
                </article>

                <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)]">
                  <h2 className="font-black text-[#15324a]">{t("municipal_podium")}</h2>
                  {filteredMunicipalRankings.length ? (
                    <div className="mt-4 space-y-3">
                      {filteredMunicipalRankings.slice(0, 3).map((ranking) => (
                        <div key={ranking.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3">
                          <span className={`flex h-9 w-9 items-center justify-center rounded-full font-black ${ranking.rank_position === 1 ? "bg-amber-100 text-amber-700" : ranking.rank_position === 2 ? "bg-slate-200 text-slate-700" : "bg-orange-100 text-orange-700"}`}>{ranking.rank_position}</span>
                          <div className="min-w-0 flex-1"><p className="truncate text-sm font-black text-[#15324a]">{municipalityName(ranking.municipality_id)}</p><p className="text-xs text-slate-500">{ranking.average_score} {t("average_points")}</p></div>
                        </div>
                      ))}
                    </div>
                  ) : <p className="mt-5 text-sm text-slate-500">{t("ranking_not_calculated")}</p>}
                </article>
              </section>
            </>
          )}

          {tab === "competitions" && (
            <>
              {canCompute && selectedCompetitionId && (
                <div className="mb-4 flex justify-end">
                  <button onClick={() => setShowCategoryForm(true)} className="rounded-xl bg-[#087b67] px-4 py-2.5 text-sm font-bold text-white">{t("configure_test")}</button>
                </div>
              )}
              <section className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {competitions.map((competition) => (
                  <button key={competition.id} onClick={() => { setSelectedCompetitionId(competition.id); setTab("overview") }} className="rounded-2xl border border-slate-200/80 bg-white p-5 text-start shadow-[0_8px_24px_rgba(21,50,74,.04)] transition hover:-translate-y-1 hover:border-[#087b67]">
                    <div className="mb-4 flex items-start justify-between gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fff0d7] text-[#9a6419]"><Trophy className="h-5 w-5" /></span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${competition.is_published ? "bg-[#e8f7f2] text-[#087b67]" : "bg-slate-100 text-slate-600"}`}>{competition.is_published ? t("published") : t("draft")}</span></div>
                    <h2 className="font-black text-[#15324a]">{localizedCompetitionTitle(competition)}</h2>
                    <p className="mt-2 text-xs font-bold uppercase text-slate-400">{competition.competition_code}</p>
                    <p className="mt-3 text-sm text-slate-500">{formatDate(competition.starts_at)} – {formatDate(competition.ends_at)}</p>
                    <span className="mt-4 flex items-center gap-1 text-xs font-bold text-[#087b67]">{t("open")} <ChevronRight className="h-3.5 w-3.5" /></span>
                  </button>
                ))}
                {!competitions.length && <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">{t("no_competition_saved")}</div>}
              </section>

              {categories.length > 0 && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)]">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-black text-[#15324a]">{t("configured_challenges")}</h2>
                    {canCompute && <button onClick={() => setShowCategoryForm(true)} className="rounded-xl bg-[#087b67] px-3 py-2 text-xs font-bold text-white">{t("add_challenge")}</button>}
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {categories.map((category) => {
                      const subject = subjects.find((item) => item.id === category.subject_id)
                      const format = formats.find((item) => item.code === category.format_code)
                      return (
                        <div key={category.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                          <p className="font-black text-[#15324a]">{subject ? localizedSubject(subject) : t("challenges")}</p>
                          <p className="mt-1 text-sm text-slate-500">{format ? localizedFormat(format) : t("classic_quiz")}</p>
                          <p className="mt-2 text-xs font-bold text-[#087b67]">{category.max_questions} {t("questions")} · {t("weight")} {category.weight}</p>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )}
            </>
          )}

          {tab === "teams" && (
            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(21,50,74,.05)]">
              <div className="overflow-x-auto">
                <table className="w-full text-sm"><thead className="bg-slate-50 dark:bg-slate-900"><tr><th className="px-4 py-3 text-start font-bold text-slate-600 dark:text-slate-300">{t("team")}</th><th className="px-4 py-3 text-start font-bold text-slate-600 dark:text-slate-300">{t("column_code")}</th><th className="px-4 py-3 text-start font-bold text-slate-600 dark:text-slate-300">{t("municipalities")}</th><th className="px-4 py-3 text-start font-bold text-slate-600 dark:text-slate-300">{t("column_status")}</th></tr></thead><tbody>{teams.map((team) => <tr key={team.id} className="border-t border-slate-100 dark:border-slate-800"><td className="px-4 py-3 font-bold text-[#15324a] dark:text-slate-100">{localizedName(team)}</td><td className="px-4 py-3 text-slate-500 dark:text-slate-300">{team.team_code}</td><td className="px-4 py-3 text-slate-700 dark:text-slate-200">{municipalityName(team.municipality_id)}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${team.is_eligible ? "bg-[#e8f7f2] text-[#087b67]" : "bg-slate-100 text-slate-600"}`}>{team.is_eligible ? t("eligible") : t("not_eligible")}</span></td></tr>)}</tbody></table>
              </div>
              {!teams.length && <p className="p-10 text-center text-sm text-slate-500">{t("no_team_saved")}</p>}
            </section>
          )}

          {tab === "sessions" && (
            <section className="space-y-4">
              {sessionsLoading ? (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">{t("loading_sessions")}</div>
              ) : sessionsError ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-800">{sessionsError}</div>
              ) : filteredSessions.length ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredSessions.map((session) => {
                    const team = teams.find((item) => item.id === session.team_id)
                    const syncStatus = session.sync_status?.toLowerCase() || "offline"
                    const syncStatusLabel = syncStatus === "synced" || syncStatus === "synchronized"
                      ? t("synced")
                      : syncStatus === "syncing"
                        ? t("syncing")
                        : t("offline_mode")
                    return (
                      <article key={session.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)]">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#dff5ef] text-[#087b67]">
                            <CalendarDays className="h-5 w-5" />
                          </div>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${session.is_validated ? "bg-[#e8f7f2] text-[#087b67]" : "bg-amber-100 text-amber-800"}`}>
                            {session.is_validated ? t("validated") : t("to_validate")}
                          </span>
                        </div>
                        <h2 className="mt-4 truncate font-black text-[#15324a]">{session.session_code}</h2>
                        <p className="mt-1 text-sm text-slate-500">{team ? localizedName(team) : t("team_unavailable")}</p>
                        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                          <p className="flex items-center justify-between gap-3"><span>{t("start")}</span><strong className="text-end text-slate-700">{formatDateTime(session.started_at)}</strong></p>
                          <p className="flex items-center justify-between gap-3"><span>{t("end")}</span><strong className="text-end text-slate-700">{session.ended_at ? formatDateTime(session.ended_at) : t("ongoing")}</strong></p>
                          <p className="flex items-center justify-between gap-3"><span>{t("synchronization")}</span><strong className={`rounded-full px-2 py-1 ${syncStatus === "synced" || syncStatus === "synchronized" ? "bg-[#e8f7f2] text-[#087b67]" : "bg-slate-100 text-slate-600"}`}>{syncStatusLabel}</strong></p>
                        </div>
                      </article>
                    )
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><CalendarDays className="h-5 w-5" /></div>
                  <h2 className="mt-4 font-black text-[#15324a]">{t("no_session_saved")}</h2>
                  <p className="mt-2 text-sm text-slate-500">{t("sessions_description")}</p>
                </div>
              )}
            </section>
          )}

          {tab === "rewards" && (
            <section className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
              <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">{t("distinctions")}</p>
                    <h2 className="mt-1 font-black text-[#15324a]">{t("rewards")}</h2>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff0d7] text-[#9a6419]"><Award className="h-5 w-5" /></span>
                </div>
                {rewardsLoading ? (
                  <p className="mt-5 text-sm text-slate-500">{t("loading_rewards")}</p>
                ) : rewardsError ? (
                  <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800">{rewardsError}</p>
                ) : rewards.length ? (
                  <div className="mt-4 space-y-3">
                    {rewards.map((reward) => (
                      <div key={reward.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-black text-[#15324a]">{localizedReward(reward)}</p>
                            <p className="mt-1 text-xs text-slate-500">{reward.reward_type} · {reward.level}</p>
                          </div>
                          <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${reward.is_active ? "bg-[#e8f7f2] text-[#087b67]" : "bg-slate-200 text-slate-600"}`}>{reward.is_active ? t("active") : t("inactive")}</span>
                        </div>
                        {localizedRewardDescription(reward) && <p className="mt-3 text-sm leading-5 text-slate-500">{localizedRewardDescription(reward)}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-8 text-center">
                    <p className="font-bold text-[#15324a]">{t("no_rewards")}</p>
                    <p className="mt-1 text-sm text-slate-500">{t("badges_description")}</p>
                  </div>
                )}
              </article>

              <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">{t("attestations")}</p>
                    <h2 className="mt-1 font-black text-[#15324a]">{t("certificates")}</h2>
                  </div>
                  <span className="rounded-full bg-[#e8f7f2] px-3 py-1.5 text-xs font-black text-[#087b67]">{filteredCertificates.length}</span>
                </div>
                {certificatesLoading ? (
                  <p className="mt-5 text-sm text-slate-500">{t("loading_certificates")}</p>
                ) : certificatesError ? (
                  <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800">{certificatesError}</p>
                ) : filteredCertificates.length ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {filteredCertificates.map((certificate) => {
                      const recipientTeam = certificate.recipient_type === "team" ? teams.find((item) => item.id === certificate.recipient_id) : undefined
                      const recipientLabel = certificate.recipient_type === "team"
                        ? t("team")
                        : certificate.recipient_type === "municipality"
                          ? t("municipalities")
                          : certificate.recipient_type
                      const recipientName = recipientTeam ? localizedName(recipientTeam) : `${recipientLabel} · ${certificate.recipient_id.slice(0, 8)}`
                      return (
                        <div key={certificate.id} className="rounded-xl border border-slate-100 bg-[#f7faf9] p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#087b67] shadow-sm"><Medal className="h-5 w-5" /></div>
                            <span className={`rounded-full px-2 py-1 text-xs font-bold ${certificate.is_active ? "bg-[#e8f7f2] text-[#087b67]" : "bg-slate-200 text-slate-600"}`}>{certificate.is_active ? t("issued") : t("inactive")}</span>
                          </div>
                          <h3 className="mt-3 font-black text-[#15324a]">{localizedCertificate(certificate)}</h3>
                          <p className="mt-1 text-xs text-slate-500">{recipientName}</p>
                          <p className="mt-3 text-xs font-bold text-slate-400">{certificate.certificate_code} · {formatDate(certificate.issued_at)}</p>
                          {certificate.pdf_url && <a href={certificate.pdf_url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-xs font-black text-[#087b67] hover:underline">{t("view_certificate")} <ChevronRight className="h-3.5 w-3.5" /></a>}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-10 text-center">
                    <p className="font-bold text-[#15324a]">{t("no_certificate")}</p>
                    <p className="mt-1 text-sm text-slate-500">{t("certificates_description")}</p>
                  </div>
                )}
              </article>
            </section>
          )}

          {tab === "rankings" && (
            <section className="grid gap-5 xl:grid-cols-2">
              <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(21,50,74,.05)]">
                <div className="flex items-center justify-between border-b border-slate-100 p-4"><h2 className="font-black text-[#15324a]">{t("team_ranking")}</h2>{canCompute && <button onClick={() => void computeRankings()} disabled={computing || !selectedCompetitionId} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-50">{computing ? t("calculating") : t("calculate")}</button>}</div>
                {filteredTeamRankings.length ? <div className="divide-y divide-slate-100">{filteredTeamRankings.map((ranking) => { const team = teams.find((item) => item.id === ranking.team_id); return <div key={ranking.id} className="flex items-center gap-3 px-4 py-3"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e8f7f2] text-xs font-black text-[#087b67]">{ranking.rank_position}</span><p className="min-w-0 flex-1 truncate text-sm font-bold text-[#15324a]">{team ? localizedName(team) : ranking.team_id.slice(0, 8)}</p><strong className="text-sm text-[#15324a]">{ranking.total_score} {t("points")}</strong></div> })}</div> : <p className="p-8 text-center text-sm text-slate-500">{t("no_team_ranking")}</p>}
              </article>
              <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(21,50,74,.05)]">
                <div className="border-b border-slate-100 p-4"><h2 className="font-black text-[#15324a]">{t("municipality_ranking")}</h2></div>
                {filteredMunicipalRankings.length ? <div className="divide-y divide-slate-100">{filteredMunicipalRankings.map((ranking) => <div key={ranking.id} className="flex items-center gap-3 px-4 py-3"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fff0d7] text-xs font-black text-[#9a6419]">{ranking.rank_position}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-[#15324a]">{municipalityName(ranking.municipality_id)}</p><p className="text-xs text-slate-500">{ranking.eligible_team_count} {t("teams").toLowerCase()}</p></div><strong className="text-sm text-[#15324a]">{ranking.average_score} {t("points")}</strong></div>)}</div> : <p className="p-8 text-center text-sm text-slate-500">{t("no_municipality_ranking")}</p>}
              </article>
            </section>
          )}
        </>
      )}

      {showCategoryForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/40 p-4 backdrop-blur-sm">
          <form onSubmit={addCategory} className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="mb-4 text-lg font-black text-[#15324a]">{t("configure_test")}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-bold text-slate-700">{t("age_category")}
                <select name="age_category_id" required className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2">
                  <option value="">{t("select")}</option>
                  {ageCategories.map((category) => <option key={category.id} value={category.id}>{localizedAgeCategory(category)}</option>)}
                </select>
              </label>
              <label className="text-sm font-bold text-slate-700">{t("challenges")}
                <select name="subject_id" required className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2">
                  <option value="">{t("select")}</option>
                  {subjects.map((subject) => <option key={subject.id} value={subject.id}>{localizedSubject(subject)}</option>)}
                </select>
              </label>
              <label className="text-sm font-bold text-slate-700">{t("format")}
                <select name="format_code" required className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2">
                  {formats.map((format) => <option key={format.code} value={format.code}>{localizedFormat(format)}</option>)}
                </select>
              </label>
              <label className="text-sm font-bold text-slate-700">{t("max_questions")}
                <input name="max_questions" type="number" min="1" max="100" defaultValue="20" required className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2" />
              </label>
              <label className="text-sm font-bold text-slate-700">{t("duration_minutes")}
                <input name="time_limit_minutes" type="number" min="1" max="180" defaultValue="30" className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2" />
              </label>
              <label className="text-sm font-bold text-slate-700">{t("weight")}
                <input name="weight" type="number" min="0.1" max="10" step="0.1" defaultValue="1" required className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2" />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setShowCategoryForm(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold">{t("cancel")}</button>
              <button disabled={savingCategory} className="rounded-xl bg-[#087b67] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{savingCategory ? t("saving") : t("add")}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
