import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Moon, Sun, Volume2, Square, Languages } from "lucide-react"

type Theme = "light" | "dark"
type SpeechState = "idle" | "unsupported" | "error" | "speaking"

const SPEECH_EVENT = "saida-speech-state"

function broadcastSpeechState(state: SpeechState) {
  window.dispatchEvent(new CustomEvent(SPEECH_EVENT, { detail: state }))
}

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark")
  document.documentElement.style.colorScheme = theme
  localStorage.setItem("saida-theme", theme)
}

export default function PreferenceControls({ compact = false }: { compact?: boolean }) {
  const { t, i18n } = useTranslation()
  const [theme, setTheme] = useState<Theme>(() =>
    localStorage.getItem("saida-theme") === "dark" ? "dark" : "light",
  )
  const [speaking, setSpeaking] = useState(false)
  const [speechState, setSpeechState] = useState<SpeechState>("idle")

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      broadcastSpeechState("unsupported")
    }
    const sync = (event: Event) => {
      const state = (event as CustomEvent<SpeechState>).detail
      setSpeechState(state)
      setSpeaking(state === "speaking")
    }
    window.addEventListener(SPEECH_EVENT, sync)
    return () => {
      window.removeEventListener(SPEECH_EVENT, sync)
      if ("speechSynthesis" in window) window.speechSynthesis.cancel()
    }
  }, [])

  const changeLanguage = (lng: "ar" | "fr" | "en") => {
    void i18n.changeLanguage(lng)
    localStorage.setItem("saida-language", lng)
  }

  const toggleTheme = () => setTheme((current) => (current === "dark" ? "light" : "dark"))

  const stopGreeting = () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel()
    broadcastSpeechState("idle")
  }

  const speakGreeting = () => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setSpeechState("unsupported")
      broadcastSpeechState("unsupported")
      return
    }
    window.speechSynthesis.cancel()
    const message = t("kindness_greeting")
    const utterance = new SpeechSynthesisUtterance(message)
    const lng = i18n.language?.startsWith("ar") ? "ar-SA" : i18n.language?.startsWith("fr") ? "fr-FR" : "en-US"
    utterance.lang = lng
    utterance.rate = 0.92
    utterance.pitch = 1.08
    utterance.onstart = () => {
      setSpeaking(true)
      setSpeechState("speaking")
      broadcastSpeechState("speaking")
    }
    utterance.onend = () => {
      setSpeaking(false)
      setSpeechState("idle")
      broadcastSpeechState("idle")
    }
    utterance.onerror = () => {
      setSpeaking(false)
      setSpeechState("error")
      broadcastSpeechState("error")
    }
    try {
      window.speechSynthesis.speak(utterance)
    } catch {
      broadcastSpeechState("error")
    }
  }

  return (
    <div className={compact ? "flex flex-wrap items-center gap-2" : "space-y-3"}>
      <div className="flex items-center gap-1" aria-label={t("language")}>
        <Languages className="me-1 h-4 w-4 text-gray-400" aria-hidden="true" />
        {(["ar", "fr", "en"] as const).map((lng) => (
          <button
            type="button"
            key={lng}
            onClick={() => changeLanguage(lng)}
            aria-pressed={i18n.resolvedLanguage === lng}
            className={`min-h-11 rounded-lg border px-2.5 py-2 text-xs font-bold transition ${
              i18n.resolvedLanguage === lng
                ? "border-saida-600 bg-saida-600 text-white"
                : "border-gray-300 bg-white text-gray-600 hover:border-saida-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            {lng.toUpperCase()}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        className="flex min-h-11 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:border-saida-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        aria-label={theme === "dark" ? t("switch_to_light") : t("switch_to_dark")}
      >
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        <span>{theme === "dark" ? t("light_theme") : t("dark_theme")}</span>
      </button>

      {speaking ? (
        <button
          type="button"
          onClick={stopGreeting}
          className="flex min-h-11 items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-sm font-bold text-white"
          aria-label={t("stop_greeting")}
        >
          <Square className="h-4 w-4" fill="currentColor" />
          {t("stop_greeting")}
        </button>
      ) : (
        <button
          type="button"
          onClick={speakGreeting}
          disabled={speechState === "unsupported"}
          className="flex min-h-11 items-center gap-2 rounded-lg border border-[#087b67] bg-[#effaf6] px-3 py-2 text-sm font-bold text-[#087b67] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#55d3b1] dark:bg-slate-900 dark:text-[#55d3b1]"
          aria-label={t("play_kindness_greeting")}
        >
          <Volume2 className="h-4 w-4" />
          {t("play_greeting")}
        </button>
      )}
      <p className="text-xs text-gray-500 dark:text-slate-400" role="status" aria-live="polite">
        {speechState === "unsupported"
          ? t("speech_unsupported")
          : speechState === "error"
            ? t("speech_error")
            : speechState === "speaking"
              ? t("speech_speaking")
              : t("speech_ready")}
      </p>
    </div>
  )
}
