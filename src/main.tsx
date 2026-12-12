import React from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"

import "./styles.css"
import App from "./App"

import { StatusBar, Style } from "@capacitor/status-bar"
import { Capacitor } from "@capacitor/core"

import { ThemeProvider } from "@mui/material/styles"
import { glassTheme } from "./theme/glassTheme"

/* Android StatusBar setup */
if (Capacitor.getPlatform() === "android") {
  StatusBar.setOverlaysWebView({ overlay: false })
  StatusBar.setStyle({ style: Style.Dark })
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider theme={glassTheme}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
)
