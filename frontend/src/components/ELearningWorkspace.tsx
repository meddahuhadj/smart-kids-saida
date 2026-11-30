import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import {
  ArrowLeft,
  Calculator,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Leaf,
  Languages,
  LockKeyhole,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react"

type Lesson = {
  id: string
  titleKey: string
  leadKey: string
  detailKey: string
  tipKey: string
  minutes: number
  questionKey: string
  options: [string, string, string]
  correctAnswer: number
  explanationKey: string
}

type LearningPath = {
  id: string
  titleKey: string
  copyKey: string
  accent: string
  icon: typeof Calculator
  lessons: Lesson[]
}

type QuizResult = {
  selectedAnswer: number | null
  submitted: boolean
  correct: boolean
  attempts: number
  updatedAt: string
}

type LearningProgress = {
  version: 1
  catalogVersion: "learning-starter-1"
  activePathId: string | null
  activeLessonId: string | null
  completedLessonIds: string[]
  quizResults: Record<string, QuizResult>
  updatedAt: string
}

const STORAGE_KEY = "saida-elearning-progress"
const SCHEMA_VERSION = 1
const CATALOG_VERSION = "learning-starter-1"

const PATHS: LearningPath[] = [
  {
    id: "math",
    titleKey: "learning_math_title",
    copyKey: "learning_math_copy",
    accent: "teal",
    icon: Calculator,
    lessons: [
      {
        id: "math-numbers",
        titleKey: "learning_math_numbers_title",
        leadKey: "learning_math_numbers_lead",
        detailKey: "learning_math_numbers_detail",
        tipKey: "learning_math_numbers_tip",
        minutes: 4,
        questionKey: "learning_math_numbers_question",
        options: ["learning_math_numbers_option_a", "learning_math_numbers_option_b", "learning_math_numbers_option_c"],
        correctAnswer: 1,
        explanationKey: "learning_math_numbers_explanation",
      },
      {
        id: "math-shapes",
        titleKey: "learning_math_shapes_title",
        leadKey: "learning_math_shapes_lead",
        detailKey: "learning_math_shapes_detail",
        tipKey: "learning_math_shapes_tip",
        minutes: 5,
        questionKey: "learning_math_shapes_question",
        options: ["learning_math_shapes_option_a", "learning_math_shapes_option_b", "learning_math_shapes_option_c"],
        correctAnswer: 0,
        explanationKey: "learning_math_shapes_explanation",
      },
    ],
  },
  {
    id: "science",
    titleKey: "learning_science_title",
    copyKey: "learning_science_copy",
    accent: "green",
    icon: Leaf,
    lessons: [
      {
        id: "science-plants",
        titleKey: "learning_science_plants_title",
        leadKey: "learning_science_plants_lead",
        detailKey: "learning_science_plants_detail",
        tipKey: "learning_science_plants_tip",
        minutes: 5,
        questionKey: "learning_science_plants_question",
        options: ["learning_science_plants_option_a", "learning_science_plants_option_b", "learning_science_plants_option_c"],
        correctAnswer: 2,
        explanationKey: "learning_science_plants_explanation",
      },
      {
        id: "science-water",
        titleKey: "learning_science_water_title",
        leadKey: "learning_science_water_lead",
        detailKey: "learning_science_water_detail",
        tipKey: "learning_science_water_tip",
        minutes: 6,
        questionKey: "learning_science_water_question",
        options: ["learning_science_water_option_a", "learning_science_water_option_b", "learning_science_water_option_c"],
        correctAnswer: 1,
        explanationKey: "learning_science_water_explanation",
      },
    ],
  },
  {
    id: "language",
    titleKey: "learning_language_title",
    copyKey: "learning_language_copy",
    accent: "gold",
    icon: Languages,
    lessons: [
      {
        id: "language-greetings",
        titleKey: "learning_language_greetings_title",
        leadKey: "learning_language_greetings_lead",
        detailKey: "learning_language_greetings_detail",
        tipKey: "learning_language_greetings_tip",
        minutes: 4,
        questionKey: "learning_language_greetings_question",
        options: ["learning_language_greetings_option_a", "learning_language_greetings_option_b", "learning_language_greetings_option_c"],
        correctAnswer: 1,
        explanationKey: "learning_language_greetings_explanation",
      },
      {
        id: "language-opposites",
        titleKey: "learning_language_opposites_title",
        leadKey: "learning_language_opposites_lead",
        detailKey: "learning_language_opposites_detail",
        tipKey: "learning_language_opposites_tip",
        minutes: 5,
        questionKey: "learning_language_opposites_question",
        options: ["learning_language_opposites_option_a", "learning_language_opposites_option_b", "learning_language_opposites_option_c"],
        correctAnswer: 2,
        explanationKey: "learning_language_opposites_explanation",
      },
    ],
  },
]

const ALL_LESSONS = PATHS.flatMap((path) => path.lessons)
const VALID_LESSON_IDS = new Set(ALL_LESSONS.map((lesson) => lesson.id))
const VALID_PATH_IDS = new Set(PATHS.map((path) => path.id))

function nowIso() {
  return new Date().toISOString()
}

function emptyProgress(): LearningProgress {
  return {
    version: SCHEMA_VERSION,
    catalogVersion: CATALOG_VERSION,
    activePathId: null,
    activeLessonId: null,
    completedLessonIds: [],
    quizResults: {},
    updatedAt: nowIso(),
  }
}

function readProgress(): LearningProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyProgress()
    const value = JSON.parse(raw) as Partial<LearningProgress>
    if (
      value.version !== SCHEMA_VERSION ||
      value.catalogVersion !== CATALOG_VERSION ||
      typeof value !== "object"
    ) {
      return emptyProgress()
    }

    const completedLessonIds = Array.isArray(value.completedLessonIds)
      ? value.completedLessonIds.filter((id): id is string => typeof id === "string" && VALID_LESSON_IDS.has(id))
      : []
    const quizResults: Record<string, QuizResult> = {}
    if (value.quizResults && typeof value.quizResults === "object") {
      Object.entries(value.quizResults).forEach(([lessonId, result]) => {
        if (!VALID_LESSON_IDS.has(lessonId) || !result || typeof result !== "object") return
        const candidate = result as Partial<QuizResult>
        quizResults[lessonId] = {
          selectedAnswer: typeof candidate.selectedAnswer === "number" &&
            candidate.selectedAnswer >= 0 && candidate.selectedAnswer <= 2
            ? candidate.selectedAnswer
            : null,
          submitted: candidate.submitted === true,
          correct: candidate.correct === true,
          attempts: typeof candidate.attempts === "number" && candidate.attempts >= 0
            ? Math.floor(candidate.attempts)
            : 0,
          updatedAt: typeof candidate.updatedAt === "string" ? candidate.updatedAt : nowIso(),
        }
      })
    }

    const activeLessonId = typeof value.activeLessonId === "string" && VALID_LESSON_IDS.has(value.activeLessonId)
      ? value.activeLessonId
      : null
    const activePathId = typeof value.activePathId === "string" && VALID_PATH_IDS.has(value.activePathId)
      ? value.activePathId
      : activeLessonId
        ? PATHS.find((path) => path.lessons.some((lesson) => lesson.id === activeLessonId))?.id ?? null
        : null

    return {
      version: SCHEMA_VERSION,
      catalogVersion: CATALOG_VERSION,
      activePathId,
      activeLessonId,
      completedLessonIds: Array.from(new Set(completedLessonIds)),
      quizResults,
      updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : nowIso(),
    }
  } catch {
    return emptyProgress()
  }
}

function accentClasses(accent: string) {
  if (accent === "green") return {
    icon: "bg-[#e6f5dc] text-[#47753a] dark:bg-slate-800 dark:text-emerald-300",
    progress: "bg-[#eef8e8] text-[#47753a]",
  }
  if (accent === "gold") return {
    icon: "bg-[#fff0d7] text-[#9a6419] dark:bg-slate-800 dark:text-amber-300",
    progress: "bg-[#fff7e7] text-[#9a6419]",
  }
  return {
    icon: "bg-[#dff5ef] text-[#087b67] dark:bg-slate-800 dark:text-emerald-300",
    progress: "bg-[#edf8f5] text-[#087b67]",
  }
}

export default function ELearningWorkspace() {
  const { t, i18n } = useTranslation()
  const [progress, setProgress] = useState<LearningProgress>(() => readProgress())

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ...progress,
        updatedAt: nowIso(),
      }))
    } catch {
      // Progress remains usable for this session if storage is unavailable.
    }
  }, [progress])

  const activeLesson = useMemo(
    () => ALL_LESSONS.find((lesson) => lesson.id === progress.activeLessonId) ?? null,
    [progress.activeLessonId],
  )
  const activePath = useMemo(
    () => PATHS.find((path) => path.id === progress.activePathId) ?? null,
    [progress.activePathId],
  )
  const completedCount = progress.completedLessonIds.length
  const totalCount = ALL_LESSONS.length
  const overallPercent = totalCount ? Math.round((completedCount / totalCount) * 100) : 0
  const allComplete = completedCount === totalCount

  const openLesson = (pathId: string, lessonId: string) => {
    setProgress((current) => ({
      ...current,
      activePathId: pathId,
      activeLessonId: lessonId,
      updatedAt: nowIso(),
    }))
  }

  const openPath = (path: LearningPath) => {
    const lesson = path.lessons.find((item) => !progress.completedLessonIds.includes(item.id)) ?? path.lessons[0]
    openLesson(path.id, lesson.id)
  }

  const openResume = () => {
    const lesson = ALL_LESSONS.find((item) => !progress.completedLessonIds.includes(item.id))
      ?? ALL_LESSONS[0]
    const path = PATHS.find((item) => item.lessons.some((candidate) => candidate.id === lesson.id))
    if (path) openLesson(path.id, lesson.id)
  }

  const closeLesson = () => {
    setProgress((current) => ({
      ...current,
      activeLessonId: null,
      activePathId: null,
      updatedAt: nowIso(),
    }))
  }

  const selectAnswer = (lessonId: string, answerIndex: number) => {
    setProgress((current) => {
      const previous = current.quizResults[lessonId]
      return {
        ...current,
        quizResults: {
          ...current.quizResults,
          [lessonId]: {
            selectedAnswer: answerIndex,
            submitted: false,
            correct: false,
            attempts: previous?.attempts ?? 0,
            updatedAt: nowIso(),
          },
        },
        updatedAt: nowIso(),
      }
    })
  }

  const submitAnswer = (lesson: Lesson) => {
    const result = progress.quizResults[lesson.id]
    if (!result || result.selectedAnswer === null) return
    const correct = result.selectedAnswer === lesson.correctAnswer
    setProgress((current) => {
      const previous = current.quizResults[lesson.id]
      const attempts = (previous?.attempts ?? 0) + 1
      const completedLessonIds = correct
        ? Array.from(new Set([...current.completedLessonIds, lesson.id]))
        : current.completedLessonIds
      return {
        ...current,
        completedLessonIds,
        quizResults: {
          ...current.quizResults,
          [lesson.id]: {
            selectedAnswer: result.selectedAnswer,
            submitted: true,
            correct,
            attempts,
            updatedAt: nowIso(),
          },
        },
        updatedAt: nowIso(),
      }
    })
  }

  const goToNextLesson = () => {
    if (!activeLesson) return
    const currentIndex = ALL_LESSONS.findIndex((lesson) => lesson.id === activeLesson.id)
    const next = ALL_LESSONS[currentIndex + 1]
    if (!next) {
      closeLesson()
      return
    }
    const path = PATHS.find((item) => item.lessons.some((lesson) => lesson.id === next.id))
    if (path) openLesson(path.id, next.id)
  }

  const resetProgress = () => {
    if (!window.confirm(t("learning_reset_confirm"))) return
    setProgress(emptyProgress())
  }

  const locale = i18n.language?.startsWith("ar")
    ? ("ar-DZ" as const)
    : i18n.language?.startsWith("fr")
      ? ("fr-FR" as const)
      : ("en-US" as const)

  if (activeLesson && activePath) {
    const result = progress.quizResults[activeLesson.id]
    const submitted = result?.submitted === true
    const isCorrect = result?.correct === true
    const selectedAnswer = result?.selectedAnswer ?? null
    const currentIndex = ALL_LESSONS.findIndex((lesson) => lesson.id === activeLesson.id)
    const lessonIndexInPath = activePath.lessons.findIndex((lesson) => lesson.id === activeLesson.id)

    return (
      <div className="mx-auto max-w-[1180px] pb-8">
        <header className="mb-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={closeLesson}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-[#15324a] hover:border-[#087b67] hover:text-[#087b67] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            {t("learning_back_to_paths")}
          </button>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {lessonIndexInPath + 1}/{activePath.lessons.length} · {t(activePath.titleKey)}
          </span>
        </header>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-[0_12px_35px_rgba(21,50,74,.07)] dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-100 px-5 py-5 dark:border-slate-800 md:px-8 md:py-7">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#087b67]">
                <span>{t("learning_lesson")} {currentIndex + 1}</span>
                <span className="h-1 w-1 rounded-full bg-slate-300" />
                <span className="flex items-center gap-1 normal-case tracking-normal">
                  <Clock3 className="h-3.5 w-3.5" />
                  {activeLesson.minutes} {t("learning_minutes")}
                </span>
              </div>
              <h1 className="text-2xl font-black leading-tight text-[#15324a] dark:text-slate-100 md:text-4xl">
                {t(activeLesson.titleKey)}
              </h1>
            </div>

            <div className="px-5 py-6 md:px-8 md:py-8">
              <p className="text-lg font-bold leading-8 text-[#15324a] dark:text-slate-100">
                {t(activeLesson.leadKey)}
              </p>
              <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300">
                {t(activeLesson.detailKey)}
              </p>
              <div className="mt-6 flex gap-3 rounded-2xl border border-[#bde6da] bg-[#eef9f5] p-4 text-sm leading-6 text-[#205e50] dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-200">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0" />
                <p><strong>{t("learning_try_it")}:</strong> {t(activeLesson.tipKey)}</p>
              </div>

              <section className="mt-8" aria-labelledby="lesson-question">
                <div className="mb-4 flex items-center justify-between">
                  <h2 id="lesson-question" className="text-xl font-black text-[#15324a] dark:text-slate-100">
                    {t("learning_quiz")}
                  </h2>
                  {result?.attempts ? (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                      {t("learning_attempts")}: {result.attempts}
                    </span>
                  ) : null}
                </div>
                <p className="mb-4 font-bold text-slate-800 dark:text-slate-100">{t(activeLesson.questionKey)}</p>
                <div className="grid gap-3">
                  {activeLesson.options.map((optionKey, answerIndex) => {
                    const chosen = selectedAnswer === answerIndex
                    const revealCorrect = submitted && answerIndex === activeLesson.correctAnswer
                    const revealIncorrect = submitted && chosen && !isCorrect
                    return (
                      <button
                        type="button"
                        key={optionKey}
                        onClick={() => !submitted && selectAnswer(activeLesson.id, answerIndex)}
                        disabled={submitted}
                        aria-pressed={chosen}
                        className={`flex min-h-[56px] items-center gap-3 rounded-xl border px-4 py-3 text-start text-sm font-bold transition ${
                          revealCorrect
                            ? "border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                            : revealIncorrect
                              ? "border-red-300 bg-red-50 text-red-800 dark:bg-red-950/30 dark:text-red-200"
                              : chosen
                                ? "border-[#087b67] bg-[#edf8f5] text-[#087b67] ring-2 ring-[#087b67]/10 dark:bg-slate-800 dark:text-emerald-300"
                                : "border-slate-200 bg-white text-slate-700 hover:border-[#087b67] hover:bg-[#f7fcfa] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        }`}
                      >
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs ${
                          chosen ? "border-current" : "border-slate-300"
                        }`}>
                          {revealCorrect ? <Check className="h-4 w-4" /> : revealIncorrect ? <XCircle className="h-4 w-4" /> : String.fromCharCode(65 + answerIndex)}
                        </span>
                        <span className="flex-1">{t(optionKey)}</span>
                      </button>
                    )
                  })}
                </div>

                {!submitted ? (
                  <button
                    type="button"
                    onClick={() => submitAnswer(activeLesson)}
                    disabled={selectedAnswer === null}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#087b67] px-5 py-3 text-sm font-black text-white shadow-[0_8px_20px_rgba(8,123,103,.18)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {t("learning_check_answer")}
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                  </button>
                ) : (
                  <div
                    aria-live="polite"
                    className={`mt-5 rounded-2xl border p-4 ${
                      isCorrect
                        ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/70 dark:bg-emerald-950/30"
                        : "border-amber-200 bg-amber-50 dark:border-amber-900/70 dark:bg-amber-950/30"
                    }`}
                  >
                    <div className="flex gap-3">
                      {isCorrect
                        ? <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
                        : <XCircle className="h-6 w-6 shrink-0 text-amber-700" />}
                      <div>
                        <p className={`font-black ${isCorrect ? "text-emerald-800 dark:text-emerald-200" : "text-amber-900 dark:text-amber-200"}`}>
                          {isCorrect ? t("learning_correct_title") : t("learning_incorrect_title")}
                        </p>
                        <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                          {t(activeLesson.explanationKey)}
                        </p>
                        {!isCorrect && (
                          <button
                            type="button"
                            onClick={() => selectAnswer(activeLesson.id, selectedAnswer ?? 0)}
                            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-black text-amber-800 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {t("learning_try_again")}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {submitted && isCorrect && (
                  <button
                    type="button"
                    onClick={goToNextLesson}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#15324a] px-5 py-3 text-sm font-black text-white"
                  >
                    {currentIndex === ALL_LESSONS.length - 1 ? t("learning_finish") : t("learning_next_lesson")}
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                  </button>
                )}
              </section>
            </div>
          </article>

          <aside className="h-fit rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)] dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">{t("learning_path")}</p>
            <h2 className="mt-1 font-black text-[#15324a] dark:text-slate-100">{t(activePath.titleKey)}</h2>
            <div className="mt-5 space-y-2">
              {activePath.lessons.map((lesson, index) => {
                const complete = progress.completedLessonIds.includes(lesson.id)
                const current = lesson.id === activeLesson.id
                return (
                  <button
                    type="button"
                    key={lesson.id}
                    onClick={() => openLesson(activePath.id, lesson.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-start ${
                      current
                        ? "border-[#087b67] bg-[#edf8f5] dark:bg-slate-800"
                        : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
                    }`}
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                      complete
                        ? "bg-[#087b67] text-white"
                        : current
                          ? "bg-white text-[#087b67] ring-1 ring-[#087b67]"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300"
                    }`}>
                      {complete ? <Check className="h-4 w-4" /> : index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-[#15324a] dark:text-slate-100">{t(lesson.titleKey)}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{lesson.minutes} {t("learning_minutes")}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </aside>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1500px] pb-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-[#087b67]">{t("learning_studio")}</p>
          <h1 className="text-3xl font-black tracking-tight text-[#15324a] dark:text-slate-100 md:text-4xl">{t("e_learning")}</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{t("learning_welcome")}</p>
        </div>
        <button
          type="button"
          onClick={resetProgress}
          disabled={completedCount === 0 && !progress.activeLessonId}
          className="flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 hover:border-amber-300 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        >
          <RotateCcw className="h-4 w-4" />
          {t("learning_reset_progress")}
        </button>
      </header>

      <section className="mb-6 grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="relative overflow-hidden rounded-[24px] bg-[#123d5a] px-6 py-7 text-white shadow-[0_18px_45px_rgba(18,61,90,.16)] md:px-8">
          <div className="absolute -end-10 -top-16 h-52 w-52 rounded-full border-[28px] border-white/[0.05]" />
          <div className="relative flex h-full flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <div className="mb-3 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#55d3b1] shadow-[0_0_0_5px_rgba(85,211,177,.12)]" />
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#aee4d6]">{t("learning_your_journey")}</span>
              </div>
              <h2 className="text-2xl font-black md:text-[32px]">
                {allComplete ? t("learning_all_complete_title") : t("learning_progress_title")}
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-6 text-slate-200">
                {allComplete ? t("learning_all_complete_copy") : t("learning_progress_copy")}
              </p>
              <button
                type="button"
                onClick={openResume}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-black text-[#15324a]"
              >
                {completedCount === 0 ? t("learning_start") : allComplete ? t("learning_review") : t("learning_resume")}
                <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>
            <div
              className="flex h-32 w-32 shrink-0 self-center items-center justify-center rounded-full"
              style={{ background: `conic-gradient(#55d3b1 ${overallPercent * 3.6}deg, rgba(255,255,255,.12) 0deg)` }}
              aria-label={`${overallPercent}% ${t("learning_progress")}`}
            >
              <div className="flex h-[104px] w-[104px] flex-col items-center justify-center rounded-full bg-[#123d5a]">
                <strong className="text-2xl">{overallPercent}%</strong>
                <span className="mt-1 text-xs text-slate-300">{completedCount}/{totalCount}</span>
              </div>
            </div>
          </div>
        </div>

        <aside className="rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(21,50,74,.05)] dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fff0d7] text-[#9a6419] dark:bg-slate-800 dark:text-amber-300">
            <Trophy className="h-5 w-5" />
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-slate-400">{t("learning_milestone")}</p>
          <p className="mt-1 text-xl font-black text-[#15324a] dark:text-slate-100">
            {completedCount === 0 ? t("learning_first_step") : `${completedCount} ${t("learning_lessons_done")}`}
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{t("learning_encouragement")}</p>
        </aside>
      </section>

      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-[#087b67]" />
        <p><strong className="text-[#15324a] dark:text-slate-100">{t("learning_device_local")}:</strong> {t("learning_device_notice")}</p>
      </div>

      {allComplete && (
        <section className="mb-5 flex items-center gap-4 rounded-[24px] border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/70 dark:bg-emerald-950/30">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
            <CheckCircle2 className="h-6 w-6" />
          </span>
          <div>
            <h2 className="font-black text-emerald-900 dark:text-emerald-200">{t("learning_completed_title")}</h2>
            <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-300">{t("learning_completed_copy")}</p>
          </div>
        </section>
      )}

      <section>
        <div className="mb-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087b67]">{t("learning_curated")}</p>
          <h2 className="mt-1 text-xl font-black text-[#15324a] dark:text-slate-100">{t("learning_choose_path")}</h2>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {PATHS.map((path) => {
            const Icon = path.icon
            const classes = accentClasses(path.accent)
            const pathCompleted = path.lessons.filter((lesson) => progress.completedLessonIds.includes(lesson.id)).length
            const pathPercent = Math.round((pathCompleted / path.lessons.length) * 100)
            return (
              <article
                key={path.id}
                className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(21,50,74,.05)] transition hover:-translate-y-1 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${classes.icon}`}>
                      <Icon className="h-6 w-6" />
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-black ${classes.progress} dark:bg-slate-800`}>
                      {pathCompleted}/{path.lessons.length}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-black text-[#15324a] dark:text-slate-100">{t(path.titleKey)}</h3>
                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500 dark:text-slate-400">{t(path.copyKey)}</p>
                  <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-[#087b67]" style={{ width: `${pathPercent}%` }} />
                  </div>
                  <button
                    type="button"
                    onClick={() => openPath(path)}
                    className="mt-5 flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm font-black text-[#15324a] hover:border-[#087b67] hover:text-[#087b67] dark:border-slate-700 dark:text-slate-100"
                  >
                    {pathCompleted === path.lessons.length ? t("learning_review") : pathCompleted > 0 ? t("learning_continue") : t("learning_start")}
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
