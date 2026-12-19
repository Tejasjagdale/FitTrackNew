import { createTheme } from "@mui/material/styles";
import type {} from "@mui/x-date-pickers/themeAugmentation";

const mobile = "@media (max-width: 700px)"
const pickerDefaults = { desktopModeMediaQuery: "@media (min-width: 701px)" }
const dialogBackground = [
  "radial-gradient(ellipse at top left, rgba(75, 197, 194, .14), transparent 58%)",
  "linear-gradient(150deg, #1c3047, #122137 55%, #101a2d)"
].join(", ")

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
    MuiDatePicker: { defaultProps: pickerDefaults },
    MuiTimePicker: { defaultProps: pickerDefaults },
    MuiPickerPopper: {
      styleOverrides: {
        paper: {
          background: dialogBackground,
          border: "1px solid rgba(156, 225, 236, .28)",
          boxShadow: "0 14px 36px rgba(2, 8, 18, .55)"
        }
      }
    },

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

    // Use the standard centered dialog above the phone breakpoint.
    MuiDialog: {
      defaultProps: { fullWidth: true, transitionDuration: { enter: 220, exit: 150 } },
      styleOverrides: {
        container: { [mobile]: { alignItems: "flex-end" } },
        paper: {
          "&&": {
            background: dialogBackground,
            border: "1px solid rgba(170,218,247,.16)",
            boxShadow: "0 12px 48px rgba(0,0,0,.32)",
            overscrollBehavior: "contain"
          },
          [mobile]: {
            margin: 0,
            width: "100%",
            height: "auto",
            maxHeight: "86vh",
            "@supports (height: 1dvh)": { maxHeight: "86dvh" },
            boxSizing: "border-box",
            padding: "0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)",
            borderRadius: "26px 26px 0 0",
            // Leave the full 320px available to the calendar on narrow phones.
            "&&": { borderWidth: "1px 0 0" },
            boxShadow: "0 -12px 48px rgba(0,0,0,.32)",
            "&::before": {
              content: '""', width: 38, height: 4, flexShrink: 0,
              borderRadius: 4, background: "rgba(207,232,252,.38)", margin: "10px auto 4px"
            },
            "@media (prefers-reduced-motion: no-preference)": {
              animation: "fitSheetEnter 280ms cubic-bezier(.2,.85,.25,1)",
              "@keyframes fitSheetEnter": { from: { transform: "translateY(100%)" } }
            }
          }
        }
      }
    },
    MuiDialogActions: {
      styleOverrides: {
        root: { padding: "12px 16px", flexWrap: "wrap", "& .MuiButton-root": { minHeight: 44 } }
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
