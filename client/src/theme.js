import { createTheme } from "@mui/material/styles";

// Premium editorial light theme — warm off-white background, white surfaces,
// Fraunces serif for display headlines, Inter for everything else.
// Layered soft shadows give depth without harsh chrome.

const palette = {
  mode: "light",
  primary: {
    main: "#4f46e5", // indigo-600
    dark: "#4338ca",
    light: "#6366f1",
    contrastText: "#ffffff",
  },
  secondary: {
    main: "#c2410c", // warm orange-700 — used sparingly for accents
  },
  background: {
    default: "#faf8f4", // warm cream
    paper: "#ffffff",
  },
  text: {
    primary: "#1c1917", // stone-900
    secondary: "#57534e", // stone-600
    disabled: "#a8a29e", // stone-400
  },
  divider: "rgba(28, 25, 23, 0.07)",
  error: { main: "#dc2626" },
  success: { main: "#059669" },
  warning: { main: "#d97706" },
  info: { main: "#0284c7" },
  action: {
    hover: "rgba(28, 25, 23, 0.04)",
    selected: "rgba(79, 70, 229, 0.08)",
  },
};

const SHADOWS = {
  xs: "0 1px 2px rgba(28, 25, 23, 0.04)",
  sm: "0 1px 3px rgba(28, 25, 23, 0.06), 0 1px 2px rgba(28, 25, 23, 0.04)",
  md: "0 4px 8px -2px rgba(28, 25, 23, 0.05), 0 2px 4px -2px rgba(28, 25, 23, 0.04)",
  lg: "0 12px 20px -6px rgba(28, 25, 23, 0.07), 0 4px 8px -4px rgba(28, 25, 23, 0.04)",
  xl: "0 24px 40px -12px rgba(28, 25, 23, 0.1), 0 8px 16px -8px rgba(28, 25, 23, 0.05)",
  primary: "0 1px 2px rgba(79, 70, 229, 0.25), 0 4px 12px rgba(79, 70, 229, 0.2)",
  primaryHover: "0 1px 2px rgba(79, 70, 229, 0.3), 0 8px 20px rgba(79, 70, 229, 0.28)",
};

const theme = createTheme({
  palette,
  typography: {
    fontFamily:
      '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
    h1: {
      fontFamily: '"Fraunces", Georgia, "Times New Roman", serif',
      fontWeight: 500,
      fontSize: "4rem",
      letterSpacing: "-0.03em",
      lineHeight: 1.04,
      fontVariationSettings: '"opsz" 144, "SOFT" 50',
    },
    h2: {
      fontFamily: '"Fraunces", Georgia, "Times New Roman", serif',
      fontWeight: 500,
      fontSize: "2.75rem",
      letterSpacing: "-0.025em",
      lineHeight: 1.1,
      fontVariationSettings: '"opsz" 144, "SOFT" 50',
    },
    h3: {
      fontFamily: '"Fraunces", Georgia, "Times New Roman", serif',
      fontWeight: 500,
      fontSize: "2rem",
      letterSpacing: "-0.02em",
      lineHeight: 1.15,
      fontVariationSettings: '"opsz" 144, "SOFT" 50',
    },
    h4: { fontWeight: 700, fontSize: "1.5rem", letterSpacing: "-0.02em", lineHeight: 1.25 },
    h5: { fontWeight: 600, fontSize: "1.125rem", letterSpacing: "-0.015em" },
    h6: { fontWeight: 600, fontSize: "0.9375rem", letterSpacing: "-0.01em" },
    body1: { fontSize: "0.9375rem", lineHeight: 1.65, color: "#292524" },
    body2: { fontSize: "0.875rem", lineHeight: 1.6, color: "#57534e" },
    button: { textTransform: "none", fontWeight: 500, letterSpacing: "-0.005em" },
    caption: { fontSize: "0.75rem", color: "#78716c", letterSpacing: "0.02em" },
    overline: { fontSize: "0.6875rem", fontWeight: 600, letterSpacing: "0.1em" },
  },
  shape: { borderRadius: 10 },
  shadows: [
    "none",
    SHADOWS.xs,
    SHADOWS.sm,
    SHADOWS.sm,
    SHADOWS.md,
    SHADOWS.md,
    SHADOWS.md,
    SHADOWS.lg,
    SHADOWS.lg,
    SHADOWS.lg,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
    SHADOWS.xl,
  ],
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: "#faf8f4",
          color: "#1c1917",
          "::selection": { background: "rgba(79, 70, 229, 0.18)" },
        },
        "*::-webkit-scrollbar": { width: 12, height: 12 },
        "*::-webkit-scrollbar-track": { background: "transparent" },
        "*::-webkit-scrollbar-thumb": {
          background: "rgba(28, 25, 23, 0.1)",
          borderRadius: 10,
          border: "3px solid transparent",
          backgroundClip: "padding-box",
        },
        "*::-webkit-scrollbar-thumb:hover": {
          background: "rgba(28, 25, 23, 0.2)",
          backgroundClip: "padding-box",
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          paddingInline: 18,
          paddingBlock: 9,
          fontSize: "0.875rem",
          fontWeight: 500,
          borderRadius: 9,
          transition: "all 0.15s cubic-bezier(0.4, 0, 0.2, 1)",
        },
        containedPrimary: {
          background: "linear-gradient(180deg, #6366f1 0%, #4f46e5 100%)",
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.18), " + SHADOWS.primary,
          "&:hover": {
            background: "linear-gradient(180deg, #6366f1 0%, #4338ca 100%)",
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.22), " + SHADOWS.primaryHover,
            transform: "translateY(-1px)",
          },
          "&:active": { transform: "translateY(0)" },
        },
        outlined: {
          borderColor: "rgba(28, 25, 23, 0.12)",
          color: "#1c1917",
          background: "#ffffff",
          boxShadow: SHADOWS.xs,
          "&:hover": {
            borderColor: "rgba(28, 25, 23, 0.2)",
            background: "#ffffff",
            boxShadow: SHADOWS.sm,
            transform: "translateY(-1px)",
          },
        },
        text: {
          color: "#44403c",
          "&:hover": { background: "rgba(28, 25, 23, 0.04)" },
        },
        sizeLarge: { paddingInline: 24, paddingBlock: 11, fontSize: "0.9375rem" },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: "rgba(250, 248, 244, 0.78)",
          backdropFilter: "saturate(140%) blur(14px)",
          WebkitBackdropFilter: "saturate(140%) blur(14px)",
          color: "#1c1917",
          boxShadow: "none",
          borderBottom: "1px solid rgba(28, 25, 23, 0.06)",
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: "#ffffff",
          backgroundImage: "none",
          border: "1px solid rgba(28, 25, 23, 0.06)",
          borderRadius: 14,
          boxShadow: SHADOWS.sm,
          transition: "border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
      },
    },
    MuiTextField: {
      defaultProps: { fullWidth: true },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: "#ffffff",
          borderRadius: 9,
          fontSize: "0.9375rem",
          transition: "box-shadow 0.15s ease, border-color 0.15s ease",
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: "rgba(28, 25, 23, 0.12)",
          },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: "rgba(28, 25, 23, 0.22)",
          },
          "&.Mui-focused": {
            boxShadow: "0 0 0 4px rgba(79, 70, 229, 0.12)",
          },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: "#4f46e5",
            borderWidth: 1,
          },
        },
        input: { paddingBlock: 11 },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: { color: "#78716c", "&.Mui-focused": { color: "#4f46e5" } },
      },
    },
    MuiLink: {
      styleOverrides: {
        root: {
          color: "#4f46e5",
          textDecoration: "none",
          fontWeight: 500,
          transition: "color 0.15s ease",
          "&:hover": { color: "#4338ca", textDecoration: "none" },
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 9,
          border: "1px solid",
          fontSize: "0.875rem",
          padding: "10px 14px",
        },
        standardError: {
          backgroundColor: "rgba(220, 38, 38, 0.06)",
          borderColor: "rgba(220, 38, 38, 0.18)",
          color: "#991b1b",
        },
        standardSuccess: {
          backgroundColor: "rgba(5, 150, 105, 0.06)",
          borderColor: "rgba(5, 150, 105, 0.18)",
          color: "#065f46",
        },
        standardInfo: {
          backgroundColor: "rgba(2, 132, 199, 0.06)",
          borderColor: "rgba(2, 132, 199, 0.18)",
          color: "#075985",
        },
        standardWarning: {
          backgroundColor: "rgba(217, 119, 6, 0.07)",
          borderColor: "rgba(217, 119, 6, 0.2)",
          color: "#92400e",
        },
        filledSuccess: { backgroundColor: "#059669", color: "#ffffff" },
        filledError: { backgroundColor: "#dc2626", color: "#ffffff" },
        filledInfo: { backgroundColor: "#0284c7", color: "#ffffff" },
        filledWarning: { backgroundColor: "#d97706", color: "#ffffff" },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: "#ffffff",
          backgroundImage: "none",
          border: "1px solid rgba(28, 25, 23, 0.06)",
          borderRadius: 16,
          boxShadow: SHADOWS.xl,
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          backgroundColor: "#ffffff",
          border: "1px solid rgba(28, 25, 23, 0.07)",
          backgroundImage: "none",
          borderRadius: 10,
          boxShadow: SHADOWS.lg,
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontSize: "0.875rem",
          paddingBlock: 8,
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: "#1c1917",
          fontSize: "0.75rem",
          borderRadius: 6,
          padding: "6px 10px",
        },
        arrow: { color: "#1c1917" },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: { borderColor: "rgba(28, 25, 23, 0.07)" },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          color: "#57534e",
          transition: "all 0.15s ease",
          "&:hover": { color: "#1c1917", background: "rgba(28, 25, 23, 0.05)" },
        },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          fontFamily: '"Inter", sans-serif',
          fontWeight: 600,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 500 },
      },
    },
  },
});

export default theme;
