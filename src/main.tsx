import React from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"

import "./styles.css"
import { restoreCredentials } from "./data/credentials"

import { ThemeProvider } from "@mui/material/styles"
import { glassTheme } from "./theme/glassTheme"

async function start() {
  await restoreCredentials().catch(() => undefined)
  const { default: App } = await import('./App')
  createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider theme={glassTheme}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
  )
}

void start()
