import { useState } from "react";
import styled from "styled-components";
import { Button, Input } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { navigate } from "../router";

const Wrap = styled.div`
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1fr 1fr;
  @media (max-width: 900px) { grid-template-columns: 1fr; }
`;

const Brand = styled.div`
  background: radial-gradient(circle at 30% 20%, rgba(99,102,241,0.25), transparent 55%),
    radial-gradient(circle at 80% 80%, rgba(34,211,238,0.18), transparent 50%),
    ${({ theme }) => theme.colors.surface};
  padding: 56px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 24px;
  @media (max-width: 900px) { display: none; }
`;

const Logo = styled.div`
  display: flex; align-items: center; gap: 12px; font-size: 22px; font-weight: 800;
  letter-spacing: -0.02em;
`;

const Feature = styled.div`
  display: flex; gap: 12px; align-items: flex-start; color: ${({ theme }) => theme.colors.textMuted};
  span:first-child { font-size: 18px; }
`;

const FormSide = styled.div`
  display: flex; align-items: center; justify-content: center; padding: 40px;
`;

const Form = styled.form`
  width: 100%; max-width: 360px; display: flex; flex-direction: column; gap: 16px;
`;

const Field = styled.div`
  display: flex; flex-direction: column; gap: 6px;
  label { font-size: 12.5px; font-weight: 600; color: ${({ theme }) => theme.colors.textMuted}; }
`;

const FieldError = styled.span`
  font-size: 12px; color: ${({ theme }) => theme.colors.danger};
`;

const FormError = styled.div`
  background: ${({ theme }) => theme.colors.dangerSoft};
  border: 1px solid rgba(239,68,68,0.3);
  color: #fca5a5;
  padding: 10px 13px; border-radius: ${({ theme }) => theme.radius.md}; font-size: 13px;
`;

const Switch = styled.p`
  text-align: center; color: ${({ theme }) => theme.colors.textMuted}; font-size: 13px;
  a { color: ${({ theme }) => theme.colors.primary}; font-weight: 600; cursor: pointer; }
`;

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const validate = () => {
    const e: typeof errors = {};
    if (!email.trim()) e.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email address.";
    if (!password) e.password = "Password is required.";
    else if (password.length < 6) e.password = "Must be at least 6 characters.";
    if (mode === "register" && confirm !== password) e.confirm = "Passwords do not match.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormError("");
    if (!validate()) return;
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(email, password);
      navigate("/");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Wrap>
      <Brand>
        <Logo>
          <span>🗄️</span> FileVault
        </Logo>
        <h1 style={{ fontSize: 34, lineHeight: 1.15, margin: 0, letterSpacing: "-0.03em", maxWidth: 420 }}>
          Your files, organized and shareable in seconds.
        </h1>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 8 }}>
          <Feature><span>📤</span><span>Drag-and-drop uploads with live per-file progress</span></Feature>
          <Feature><span>📁</span><span>Nested folders with breadcrumb navigation</span></Feature>
          <Feature><span>🔗</span><span>Expiring share links that work without a login</span></Feature>
        </div>
      </Brand>

      <FormSide>
        <Form onSubmit={submit} noValidate>
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: 22, letterSpacing: "-0.02em" }}>
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p style={{ margin: 0, color: "#9aa3b5", fontSize: 13.5 }}>
              {mode === "login" ? "Sign in to access your files." : "Start storing and sharing files."}
            </p>
          </div>

          {formError && <FormError>{formError}</FormError>}

          <Field>
            <label htmlFor="email">Email</label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            {errors.email && <FieldError>{errors.email}</FieldError>}
          </Field>

          <Field>
            <label htmlFor="password">Password</label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
            {errors.password && <FieldError>{errors.password}</FieldError>}
          </Field>

          {mode === "register" && (
            <Field>
              <label htmlFor="confirm">Confirm password</label>
              <Input
                id="confirm"
                type="password"
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
              {errors.confirm && <FieldError>{errors.confirm}</FieldError>}
            </Field>
          )}

          <Button type="submit" disabled={busy} style={{ marginTop: 4 }}>
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </Button>

          <Switch>
            {mode === "login" ? (
              <>No account?{" "}
                <a onClick={() => navigate("/register")}>Create one</a>
              </>
            ) : (
              <>Already have an account?{" "}
                <a onClick={() => navigate("/login")}>Sign in</a>
              </>
            )}
          </Switch>
        </Form>
      </FormSide>
    </Wrap>
  );
}
