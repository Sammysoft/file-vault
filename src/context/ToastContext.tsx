import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import styled, { keyframes } from "styled-components";

type ToastTone = "success" | "error" | "info";
interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastCtx {
  notify: (message: string, tone?: ToastTone) => void;
}

const Ctx = createContext<ToastCtx | null>(null);

export function useToast() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useToast must be used within ToastProvider");
  return c;
}

const slideIn = keyframes`
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
`;

const Stack = styled.div`
  position: fixed;
  bottom: 24px;
  right: 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 1000;
`;

const Item = styled.div<{ $tone: ToastTone }>`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 280px;
  max-width: 420px;
  padding: 13px 16px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surfaceAlt};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-left: 3px solid
    ${({ $tone, theme }) =>
      $tone === "success" ? theme.colors.success : $tone === "error" ? theme.colors.danger : theme.colors.primary};
  box-shadow: ${({ theme }) => theme.shadow.md};
  font-size: 13.5px;
  animation: ${slideIn} 0.22s ease;
  color: ${({ theme }) => theme.colors.text};
`;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const notify = useCallback((message: string, tone: ToastTone = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, tone, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  return (
    <Ctx.Provider value={{ notify }}>
      {children}
      <Stack>
        {toasts.map((t) => (
          <Item key={t.id} $tone={t.tone}>
            <span>{t.tone === "success" ? "✓" : t.tone === "error" ? "⚠" : "ℹ"}</span>
            <span>{t.message}</span>
          </Item>
        ))}
      </Stack>
    </Ctx.Provider>
  );
}
