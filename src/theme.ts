export const theme = {
  colors: {
    bg: "#0f1117",
    surface: "#171a23",
    surfaceAlt: "#1e2230",
    border: "#2a2f3e",
    borderStrong: "#3a4154",
    text: "#e7e9ee",
    textMuted: "#9aa3b5",
    textFaint: "#6b7385",
    primary: "#6366f1",
    primaryHover: "#5457e5",
    primarySoft: "rgba(99,102,241,0.15)",
    success: "#22c55e",
    successSoft: "rgba(34,197,94,0.15)",
    danger: "#ef4444",
    dangerSoft: "rgba(239,68,68,0.15)",
    warning: "#f59e0b",
    accent: "#22d3ee",
  },
  radius: {
    sm: "6px",
    md: "10px",
    lg: "14px",
    xl: "20px",
  },
  shadow: {
    sm: "0 1px 2px rgba(0,0,0,0.3)",
    md: "0 6px 20px rgba(0,0,0,0.35)",
    lg: "0 20px 50px rgba(0,0,0,0.5)",
  },
  font: {
    sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
} as const;

export type AppTheme = typeof theme;
