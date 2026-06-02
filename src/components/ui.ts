import styled, { css } from "styled-components";

export const Button = styled.button<{ $variant?: "primary" | "ghost" | "danger" | "subtle"; $sm?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid transparent;
  border-radius: ${({ theme }) => theme.radius.md};
  font-weight: 600;
  font-size: ${({ $sm }) => ($sm ? "12.5px" : "13.5px")};
  padding: ${({ $sm }) => ($sm ? "6px 12px" : "9px 16px")};
  transition: all 0.15s ease;
  white-space: nowrap;
  user-select: none;

  &:disabled { opacity: 0.5; cursor: not-allowed; }

  ${({ $variant = "primary", theme }) => {
    switch ($variant) {
      case "primary":
        return css`
          background: ${theme.colors.primary};
          color: #fff;
          &:hover:not(:disabled) { background: ${theme.colors.primaryHover}; }
        `;
      case "danger":
        return css`
          background: ${theme.colors.danger};
          color: #fff;
          &:hover:not(:disabled) { filter: brightness(1.1); }
        `;
      case "ghost":
        return css`
          background: transparent;
          color: ${theme.colors.text};
          border-color: ${theme.colors.border};
          &:hover:not(:disabled) { border-color: ${theme.colors.borderStrong}; background: ${theme.colors.surfaceAlt}; }
        `;
      case "subtle":
        return css`
          background: ${theme.colors.surfaceAlt};
          color: ${theme.colors.textMuted};
          &:hover:not(:disabled) { color: ${theme.colors.text}; background: ${theme.colors.border}; }
        `;
    }
  }}
`;

export const IconButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: ${({ theme }) => theme.radius.sm};
  border: 1px solid transparent;
  background: transparent;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 15px;
  transition: all 0.15s ease;
  &:hover { background: ${({ theme }) => theme.colors.surfaceAlt}; color: ${({ theme }) => theme.colors.text}; }
`;

export const Input = styled.input`
  width: 100%;
  background: ${({ theme }) => theme.colors.bg};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.md};
  padding: 11px 14px;
  color: ${({ theme }) => theme.colors.text};
  font-size: 14px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  outline: none;
  &::placeholder { color: ${({ theme }) => theme.colors.textFaint}; }
  &:focus {
    border-color: ${({ theme }) => theme.colors.primary};
    box-shadow: 0 0 0 3px ${({ theme }) => theme.colors.primarySoft};
  }
`;

export const Card = styled.div`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.lg};
`;

export const Badge = styled.span<{ $tone?: "success" | "primary" | "warning" }>`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 999px;
  ${({ $tone = "primary", theme }) => {
    const map = {
      success: [theme.colors.success, theme.colors.successSoft],
      primary: [theme.colors.primary, theme.colors.primarySoft],
      warning: [theme.colors.warning, "rgba(245,158,11,0.15)"],
    } as const;
    const [c, bg] = map[$tone];
    return css`color: ${c}; background: ${bg};`;
  }}
`;
