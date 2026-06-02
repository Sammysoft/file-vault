import styled from "styled-components";
import { navigate } from "../router";

const Bar = styled.nav`
  display: flex; align-items: center; gap: 4px; flex-wrap: wrap; font-size: 14px;
`;
const Crumb = styled.button<{ $current?: boolean }>`
  background: none; border: none; padding: 4px 8px; border-radius: 6px;
  color: ${({ $current, theme }) => ($current ? theme.colors.text : theme.colors.textMuted)};
  font-weight: ${({ $current }) => ($current ? 700 : 500)};
  font-size: ${({ $current }) => ($current ? "18px" : "14px")};
  letter-spacing: ${({ $current }) => ($current ? "-0.02em" : "0")};
  cursor: ${({ $current }) => ($current ? "default" : "pointer")};
  &:hover { color: ${({ theme }) => theme.colors.text}; }
`;
const Sep = styled.span`color: ${({ theme }) => theme.colors.textFaint}; font-size: 13px;`;

export function Breadcrumbs({ items }: { items: { id: string | null; name: string }[] }) {
  return (
    <Bar aria-label="Breadcrumb">
      {items.map((c, i) => {
        const last = i === items.length - 1;
        return (
          <span key={c.id ?? "root"} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Crumb
              $current={last}
              disabled={last}
              onClick={() => navigate(c.id ? `/folder/${c.id}` : "/")}
            >
              {c.name}
            </Crumb>
            {!last && <Sep>/</Sep>}
          </span>
        );
      })}
    </Bar>
  );
}
