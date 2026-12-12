import { createTheme } from "@mui/material/styles";

const dropdownSurface = {
  background: 'rgba(20, 33, 52, .98)',
  backdropFilter: 'blur(8px)',
  color: '#f2f7ff',
  border: '1px solid rgba(151, 197, 228, .22)',
  boxShadow: '0 10px 28px rgba(0, 0, 0, .4)'
}

export const glassTheme = createTheme({
  palette: {
    mode: "dark",

    primary: { main: "#8FDFEA", contrastText: "#09212D" },
    secondary: { main: "#64D2FF" },

    background: {
      default: "#0f172a",

      /* glass base surface */
      paper: "rgba(255,255,255,0.06)"
    },

    text: {
      primary: "#ffffff",
      secondary: "rgba(255,255,255,0.7)"
    }
  },

  typography: {
    fontFamily: "Inter, system-ui, sans-serif"
  },

  shape: {
    borderRadius: 16
  },

  components: {
    MuiMenu: { styleOverrides: { paper: dropdownSurface } },
    MuiAutocomplete: { styleOverrides: { paper: dropdownSurface } },

    /* GLOBAL SURFACE STYLE */
    MuiPaper: {
      styleOverrides: {
        root: {

          background: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 4px 16px rgba(0,0,0,0.22)"
        }
      }
    },

    MuiCard: {
      styleOverrides: {
        root: {

          background: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 4px 16px rgba(0,0,0,0.22)"
        }
      }
    },

    /* PRIMARY BUTTON */
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          textTransform: "none",
          fontWeight: 600
        },

        containedPrimary: {
          boxShadow: "0 4px 20px rgba(100,210,235,0.17)",
          "&:hover": {
            boxShadow: "0 8px 28px rgba(100,210,235,0.26)"
          }
        },

        outlined: {
          border: "1px solid rgba(255,255,255,0.2)",

          background: "rgba(255,255,255,0.04)"
        }
      }
    },

    /* GLASS DIALOG */
    MuiDialog: {
      styleOverrides: {
        paper: {
          backdropFilter: "blur(22px)",
          background: "rgba(30,41,59,0.85)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 20px 60px rgba(0,0,0,0.55)"
        }
      }
    },

    /* TEXTFIELDS */
    MuiOutlinedInput: {
      styleOverrides: {
        root: {

          background: "#17243a",

          "& fieldset": {
            borderColor: "rgba(255,255,255,0.15)"
          }
        }
      }
    }
  }
});