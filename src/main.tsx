import React from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"

import "./styles.css"
import "./data/todoDataService"
import App from "./App"
import Connect from "./components/Connect"
import { restoreCredentials } from "./data/credentials"

import { ThemeProvider } from "@mui/material/styles"
import { glassTheme } from "./theme/glassTheme"

restoreCredentials().catch(() => undefined).then(() => createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider theme={glassTheme}>
      <BrowserRouter>
        <Connect><App /></Connect>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
))
