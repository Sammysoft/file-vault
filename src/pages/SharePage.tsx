import { useEffect, useState } from "react";
import styled from "styled-components";
import { getShare, ApiError } from "../api/client";
import { Button, Card } from "../components/ui";
import { formatSize, fileEmoji } from "../utils/format";
import { navigate } from "../router";

const Wrap = styled.div`
  min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px;
  background: radial-gradient(circle at 50% 0%, rgba(99,102,241,0.12), transparent 60%);
`;

const Panel = styled(Card)`
  width: 100%; max-width: 440px; padding: 36px; text-align: center;
`;

const Preview = styled.div`
  width: 100%; aspect-ratio: 16/10; border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.bg};
  border: 1px solid ${({ theme }) => theme.colors.border};
  display: flex; align-items: center; justify-content: center; overflow: hidden; margin-bottom: 20px;
  img { width: 100%; height: 100%; object-fit: contain; }
  iframe { width: 100%; height: 100%; border: 0; }
  font-size: 64px;
`;

export function SharePage({ token }: { token: string }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof getShare>> | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setData(await getShare(token));
      } catch (e) {
        const msg = e instanceof ApiError ? e.message : "This link is invalid or has expired.";
        setError(msg);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const download = () => {
    if (!data) return;
    const a = document.createElement("a");
    a.href = data.downloadUrl;
    a.download = data.name;
    a.click();
  };

  return (
    <Wrap>
      <Panel>
        <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 20, letterSpacing: "-0.02em" }}>
          🗄️ FileVault
        </div>

        {loading && <p style={{ color: "#9aa3b5" }}>Loading shared file…</p>}

        {error && (
          <div>
            <div style={{ fontSize: 52, marginBottom: 12 }}>🔗💔</div>
            <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>Link unavailable</h2>
            <p style={{ color: "#9aa3b5", margin: "0 0 20px" }}>{error}</p>
            <Button $variant="ghost" onClick={() => navigate("/")}>Go to FileVault</Button>
          </div>
        )}

        {data && (
          <div>
            <Preview>
              {data.contentType.startsWith("image/") ? (
                <img src={data.downloadUrl} alt={data.name} />
              ) : data.contentType === "application/pdf" ? (
                <iframe src={data.downloadUrl} title={data.name} />
              ) : (
                <span>{fileEmoji(data.contentType, data.name)}</span>
              )}
            </Preview>
            <h2 style={{ margin: "0 0 4px", fontSize: 17, wordBreak: "break-word" }}>{data.name}</h2>
            <p style={{ color: "#9aa3b5", margin: "0 0 20px", fontSize: 13 }}>
              {formatSize(data.size)} · Shared with you
            </p>
            <Button onClick={download} style={{ width: "100%" }}>⬇ Download</Button>
          </div>
        )}
      </Panel>
    </Wrap>
  );
}
