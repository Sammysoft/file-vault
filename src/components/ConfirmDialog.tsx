import styled, { keyframes } from "styled-components";
import { Button } from "./ui";

const fade = keyframes`from { opacity: 0 } to { opacity: 1 }`;
const pop = keyframes`from { opacity: 0; transform: scale(0.96) } to { opacity: 1; transform: scale(1) }`;

const Overlay = styled.div`
  position: fixed; inset: 0; background: rgba(0,0,0,0.6); backdrop-filter: blur(2px);
  display: flex; align-items: center; justify-content: center; z-index: 900;
  animation: ${fade} 0.15s ease;
`;
const Box = styled.div`
  width: 100%; max-width: 400px; margin: 20px;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.lg};
  padding: 24px; box-shadow: ${({ theme }) => theme.shadow.lg};
  animation: ${pop} 0.16s ease;
`;
const Actions = styled.div`display: flex; gap: 10px; justify-content: flex-end; margin-top: 22px;`;

export interface ConfirmState {
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

export function ConfirmDialog({
  state,
  onClose,
}: {
  state: ConfirmState | null;
  onClose: () => void;
}) {
  if (!state) return null;
  return (
    <Overlay onClick={onClose}>
      <Box onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 8px", fontSize: 17 }}>{state.title}</h3>
        <p style={{ margin: 0, color: "#9aa3b5", fontSize: 13.5, lineHeight: 1.5 }}>{state.message}</p>
        <Actions>
          <Button $variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            $variant={state.danger ? "danger" : "primary"}
            onClick={() => {
              state.onConfirm();
              onClose();
            }}
          >
            {state.confirmLabel ?? "Confirm"}
          </Button>
        </Actions>
      </Box>
    </Overlay>
  );
}
