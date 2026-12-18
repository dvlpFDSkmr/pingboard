import { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import Notice from "@/components/Notice";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [topError, setTopError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (loading) return;
    setErrors({});
    setTopError("");
    setLoading(true);
    try {
      const { ok, data } = await apiFetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        body: isRegister ? { name, email, password } : { email, password },
      });
      if (ok) {
        await router.push(isRegister ? "/login" : "/");
        return;
      }
      if (Array.isArray(data?.details)) {
        const next: Record<string, string> = {};
        for (const d of data.details) next[d.field] = d.message;
        setErrors(next);
      } else {
        setTopError(data?.error ?? "Request failed");
      }
    } catch {
      setTopError("Cannot reach the server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <Link href="/" className="auth-brand">
          PingBoard
        </Link>
        <p className="eyebrow">WEBSITE MONITORING</p>
        <h1>{isRegister ? "Create account" : "Log in"}</h1>
        <p className="sub">{isRegister ? "Start monitoring your websites." : "Welcome back to PingBoard."}</p>
        {topError && <Notice kind="error" text={topError} onClose={() => setTopError("")} />}
        {isRegister && (
          <div className="field">
            <input
              className={errors.name ? "input-error" : ""}
              aria-label="Your name"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>
        )}
        <div className="field">
          <input
            className={errors.email ? "input-error" : ""}
            aria-label="Email address"
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>
        <div className="field">
          <div className="pw-row">
            <input
              className={errors.password ? "input-error" : ""}
              type={showPassword ? "text" : "password"}
              aria-label="Password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="button" className="btn btn-light btn-small" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>
        <button className="btn" onClick={submit} disabled={loading}>
          {loading ? "Please wait..." : isRegister ? "Create account" : "Log in"}
        </button>
        <p className="auth-switch">
          {isRegister ? (
            <>
              Already have an account? <Link href="/login">Log in</Link>
            </>
          ) : (
            <>
              New here? <Link href="/register">Create an account</Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
