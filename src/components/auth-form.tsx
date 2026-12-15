"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { api, User } from "@/lib/api";
import { saveSession } from "@/lib/session";
import { Brand } from "@/components/brand";
import { DeveloperContact } from "@/components/developer-contact";

export function AuthForm({ mode }: { mode: "register" | "login" }) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [usernameState, setUsernameState] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const values = new FormData(event.currentTarget);
    const user_name = String(values.get("user_name") ?? "").trim();
    const password = String(values.get("password") ?? "");

    try {
      let user: User;
      if (isRegister) {
        const first_name = String(values.get("first_name") ?? "").trim();
        const last_name = String(values.get("last_name") ?? "").trim();
        user = await api.register({ user_name, first_name, last_name, password });
        const login = await api.login({ user_name, password });
        saveSession({ accessToken: login.accessToken, user });
      } else {
        const login = await api.login({ user_name, password });
        user = { id: "", user_name, first_name: user_name, last_name: "", profile_pic: null };
        saveSession({ accessToken: login.accessToken, user });
      }
      router.push("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function checkUsername(value: string) {
    const username = value.trim();
    if (!isRegister || username.length < 3) { setUsernameState(""); return; }
    try {
      const result = await api.checkUsername(username);
      setUsernameState(result.exists ? "That username is already taken." : "That username is available.");
    } catch { setUsernameState(""); }
  }

  return <main className="auth-shell"><div className="auth-left"><div className="auth-brand"><Brand /></div><div className="auth-quote"><span>✳</span><h2>Make your work<br />easy to <em>understand.</em></h2><p>A little more context can change everything.</p></div><div className="auth-foot"><span>YOUR WORK, WITH ROOM TO BREATHE.</span><DeveloperContact /></div></div><div className="auth-right"><Link className="auth-back" href="/">← Back to home</Link><div className="auth-form-wrap"><div className="eyebrow"><span className="eyebrow-dot" /> {isRegister ? "START YOUR SKILLFOLIO" : "WELCOME BACK"}</div><h1>{isRegister ? "Your story starts here." : "Good to see you."}</h1><p className="auth-intro">{isRegister ? "Create your account and give your work a place to shine." : "Sign in to pick up right where you left off."}</p><form onSubmit={handleSubmit} className="form-stack">
      {isRegister && <div className="field-row"><label className="field"><span>First name</span><input name="first_name" autoComplete="given-name" placeholder="Alex" required /></label><label className="field"><span>Last name</span><input name="last_name" autoComplete="family-name" placeholder="Morgan" required /></label></div>}
      <label className="field"><span>Username</span><input name="user_name" autoComplete="username" placeholder="alexmorgan" minLength={3} required onBlur={(event) => checkUsername(event.target.value)} />{usernameState && <small className={usernameState.includes("available") ? "field-success" : "field-error"}>{usernameState}</small>}</label>
      <label className="field"><span>Password</span><input name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} placeholder="At least 8 characters" minLength={8} required /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-dark auth-submit" type="submit" disabled={busy} aria-busy={busy}>
        {busy && <span className="auth-spinner" aria-hidden="true" />}
        {busy ? (isRegister ? "Creating account…" : "Logging in…") : isRegister ? "Create account" : "Log in"}
        {!busy && <span aria-hidden="true">↗</span>}
      </button>
      </form><p className="auth-switch">{isRegister ? "Already have an account?" : "New to SkillFolio?"} <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Log in" : "Create an account"}</Link></p><p className="auth-terms">By continuing, you agree to keep your work and your story yours.</p></div></div></main>;
}
