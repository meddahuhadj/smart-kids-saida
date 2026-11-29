import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import "./i18n"
import "./index.css"

const savedTheme = localStorage.getItem("saida-theme")
document.documentElement.classList.toggle("dark", savedTheme === "dark")
document.documentElement.style.colorScheme = savedTheme === "dark" ? "dark" : "light"

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
