import React from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"

import "./styles.css"
import "./data/todoDataService"
import App from "./App"

import { ThemeProvider } from "@mui/material/styles"
import { glassTheme } from "./theme/glassTheme"

createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider theme={glassTheme}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
)
