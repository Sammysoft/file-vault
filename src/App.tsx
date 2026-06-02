import { ThemeProvider } from "styled-components";
import { theme } from "./theme";
import { GlobalStyle } from "./styles/global";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { useHashRoute, parseRoute, navigate } from "./router";
import { AuthPage } from "./pages/AuthPage";
import { SharePage } from "./pages/SharePage";
import { FileBrowser } from "./pages/FileBrowser";
import { useEffect } from "react";
import styled from "styled-components";

const Center = styled.div`
  min-height: 100vh; display: flex; align-items: center; justify-content: center;
  color: ${({ theme }) => theme.colors.textMuted};
`;

function Routes() {
  const { user, loading } = useAuth();
  const hash = useHashRoute();
  const route = parseRoute(hash);

  // Redirect unauthenticated users to login (except auth/share pages).
  useEffect(() => {
    if (loading) return;
    const r = parseRoute(window.location.hash || "#/");
    if (r.name === "share") return;
    if (!user && r.name !== "login" && r.name !== "register") {
      navigate("/login");
    }
    if (user && (r.name === "login" || r.name === "register")) {
      navigate("/");
    }
  }, [user, loading, hash]);

  // Public share route works with no session at all.
  if (route.name === "share") return <SharePage token={route.token} />;

  if (loading) return <Center>Loading…</Center>;

  if (!user) {
    if (route.name === "register") return <AuthPage mode="register" />;
    return <AuthPage mode="login" />;
  }

  if (route.name === "folder") return <FileBrowser key={route.folderId} folderId={route.folderId} />;
  return <FileBrowser key="root" folderId={null} />;
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <ToastProvider>
        <AuthProvider>
          <Routes />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
