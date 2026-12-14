"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, KnowledgeSource, User } from "@/lib/api";
import { clearSession, readSession, Session } from "@/lib/session";
import { Brand } from "@/components/brand";

const statusLabel: Record<KnowledgeSource["status"], string> = { uploaded: "Queued", in_progress: "Processing", success: "Ready", failed: "Failed" };
const keyStateFor = (username: string) => `skillfolio.key-state.${username}`;

export function Dashboard() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [provider, setProvider] = useState<"openai" | "groq">("openai");
  const [key, setKey] = useState("");
  const [configuredProvider, setConfiguredProvider] = useState<"openai" | "groq" | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<User | null>(null);
  const shareUrl = useMemo(() => session ? `${typeof window === "undefined" ? "" : window.location.origin}/skillfolio/hireme/${encodeURIComponent(session.user.user_name)}` : "", [session]);

  useEffect(() => {
    const activeSession = readSession();
    if (!activeSession) { router.replace("/login"); return; }
    setSession(activeSession);
    setProfile(activeSession.user);
    try {
      const keyState = window.localStorage.getItem(keyStateFor(activeSession.user.user_name));
      if (keyState) {
        const saved = JSON.parse(keyState) as { provider?: "openai" | "groq"; configured?: boolean };
        if (saved.provider === "openai" || saved.provider === "groq") setProvider(saved.provider);
        if (saved.configured && (saved.provider === "openai" || saved.provider === "groq")) setConfiguredProvider(saved.provider);
      }
    } catch { /* A stale local preference should never prevent workspace access. */ }
  }, [router]);

  useEffect(() => {
    if (!session) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    sources.filter((source) => source.status === "uploaded" || source.status === "in_progress").forEach((source) => {
      const timer = setTimeout(async () => {
        try {
          const updated = await api.getSource(source.id, session.accessToken);
          setSources((current) => current.map((item) => item.id === updated.id ? updated : item));
        } catch { /* Polling is best-effort; the next page visit can fetch status again. */ }
      }, 3500);
      timers.push(timer);
    });
    return () => timers.forEach(clearTimeout);
  }, [session, sources]);

  async function uploadFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !session) return;
    if (!/\.(pdf|docx)$/i.test(file.name)) { setError("Choose a PDF or DOCX file."); return; }
    if (file.size > 20 * 1024 * 1024) { setError("That file is over the 20 MB limit."); return; }
    setError(""); setNotice(""); setBusy(true);
    try {
      const body = new FormData(); body.append("file", file);
      const source = await api.uploadSource(body, session.accessToken);
      setSources((current) => [source, ...current]);
      setNotice(`${file.name} added. We’re getting it ready.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not upload this file."); }
    finally { setBusy(false); }
  }

  async function saveKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!session) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api.configureKey({ provider, api_key: key }, session.accessToken);
      setConfiguredProvider(result.configured ? provider : null); setKey("");
      window.localStorage.setItem(keyStateFor(session.user.user_name), JSON.stringify({ provider, configured: result.configured }));
      setNotice(result.configured ? `${provider === "openai" ? "OpenAI" : "Groq"} key saved securely.` : "Your provider key was cleared.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this key."); }
    finally { setBusy(false); }
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!session) return;
    const data = new FormData(event.currentTarget);
    const body = new FormData();
    ["user_name", "first_name", "last_name"].forEach((name) => { const value = String(data.get(name) ?? "").trim(); if (value) body.append(name, value); });
    const picture = data.get("profile_pic"); if (picture instanceof File && picture.size) body.append("profile_pic", picture);
    if ([...body.keys()].length === 0) { setNotice("Your profile is up to date."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await api.updateProfile(body, session.accessToken);
      const nextSession = { ...session, user: updated }; window.localStorage.setItem("skillfolio.session", JSON.stringify(nextSession));
      setSession(nextSession); setProfile(updated); setNotice("Profile details saved.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update your profile."); }
    finally { setBusy(false); }
  }

  async function retrySource(id: string) {
    if (!session) return;
    try { const updated = await api.retrySource(id, session.accessToken); setSources((current) => current.map((item) => item.id === id ? updated : item)); setError(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not retry this file."); }
  }

  function signOut() { clearSession(); router.push("/"); }
  if (!session || !profile) return <div className="page-loading">Opening your workspace…</div>;

  return <main className="dashboard-shell"><aside className="dashboard-sidebar"><Brand /><div className="sidebar-label">WORKSPACE</div><a className="side-link active" href="#overview"><span>◫</span> Overview</a><a className="side-link" href="#knowledge"><span>▧</span> Your knowledge</a><a className="side-link" href="#settings"><span>⚙</span> Settings</a><div className="sidebar-bottom"><span className="sidebar-label">YOUR PUBLIC PAGE</span><a className="side-share" href={shareUrl} target="_blank" rel="noreferrer">/hireme/{profile.user_name} <span>↗</span></a><div className="sidebar-user"><div className="user-avatar">{profile.first_name.slice(0, 1).toUpperCase()}</div><div><b>{profile.first_name} {profile.last_name}</b><small>@{profile.user_name}</small></div><button onClick={signOut} aria-label="Sign out" title="Sign out">↗</button></div></div></aside>
    <section className="dashboard-main"><header className="dashboard-topbar"><div><span className="topbar-overline">YOUR WORKSPACE</span><b>Profile studio</b></div><Link className="button button-dark button-small" href={`/skillfolio/hireme/${encodeURIComponent(profile.user_name)}`} target="_blank">Preview page <span>↗</span></Link></header><div className="dashboard-content" id="overview"><div className="dash-welcome"><div><div className="eyebrow"><span className="eyebrow-dot" /> YOUR PROFILE, IN PROGRESS</div><h1>Make room for<br /><em>the whole story.</em></h1><p>Add the work that shaped you, then share your page with the people who should know it.</p></div><div className="dash-art">✳<span>✳</span><small>PROFILE<br />STUDIO</small></div></div>
    {(notice || error) && <div className={error ? "notice notice-error" : "notice"} role="status">{error || notice}<button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss">×</button></div>}
    <div className="dashboard-columns"><div className="dash-column"><section className="dash-card" id="knowledge"><div className="card-heading"><div><span className="card-kicker">01 / YOUR KNOWLEDGE</span><h2>Bring in your work</h2></div><span className="card-number">{String(sources.length).padStart(2, "0")}</span></div><p className="card-copy">Give your profile the context behind your experience. PDFs and DOCX files, up to 20 MB.</p><label className="upload-zone"><input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={uploadFile} disabled={busy} /><span className="upload-plus">＋</span><b>{busy ? "Working on it…" : "Drop a file, or browse"}</b><small>PDF or DOCX · up to 20 MB</small></label>{sources.length > 0 && <div className="source-list">{sources.map((source) => <div className="source-row" key={source.id}><span className="file-icon">▤</span><div className="source-info"><b>{source.file_name}</b><small>{source.processing_error || statusLabel[source.status]}</small></div><span className={`status-pill status-${source.status}`}>{statusLabel[source.status]}</span>{source.status === "failed" && <button className="text-button" onClick={() => retrySource(source.id)}>Retry</button>}</div>)}</div>}</section>
    <section className="dash-card" id="settings"><div className="card-heading"><div><span className="card-kicker">02 / PERSONALIZE</span><h2>Your profile details</h2></div><span className="card-symbol">✳</span></div><p className="card-copy">The basics people see when they land on your page.</p><form onSubmit={saveProfile} className="profile-form"><div className="field-row"><label className="field"><span>First name</span><input name="first_name" defaultValue={profile.first_name} autoComplete="given-name" /></label><label className="field"><span>Last name</span><input name="last_name" defaultValue={profile.last_name} autoComplete="family-name" /></label></div><label className="field"><span>Username <small>· your public link</small></span><input name="user_name" defaultValue={profile.user_name} autoComplete="username" /></label><label className="field"><span>Profile photo <small>· optional, up to 5 MB</small></span><input className="file-input" name="profile_pic" type="file" accept="image/jpeg,image/png,image/webp" /></label><button className="button button-outline" type="submit" disabled={busy}>Save profile</button></form></section></div>
    <div className="dash-column"><section className="dash-card key-card"><div className="card-heading"><div><span className="card-kicker">03 / POWER YOUR PAGE</span><h2>Connect your AI</h2></div><span className="key-icon">⌘</span></div><p className="card-copy">Choose a provider and add an API key. It stays in your SkillFolio account and is never shown here again.</p><form onSubmit={saveKey} className="form-stack key-form"><label className="field"><span>Provider</span><select value={provider} onChange={(event) => setProvider(event.target.value as "openai" | "groq")}><option value="openai">OpenAI</option><option value="groq">Groq</option></select></label><label className="field"><span>API key</span><input type="password" value={key} onChange={(event) => setKey(event.target.value)} placeholder={configuredProvider === provider ? "Key saved · enter to replace" : "Paste your provider key"} autoComplete="off" /></label><button className="button button-dark full-button" type="submit" disabled={busy || (!key && configuredProvider !== provider)}>{configuredProvider === provider && !key ? "Clear saved key" : "Save key securely"}<span>↗</span></button></form><div className={`key-state ${configuredProvider === provider ? "key-ready" : ""}`}><span />{configuredProvider === provider ? "Provider key configured" : "No provider key configured"}</div></section>
    <section className="share-card"><div className="share-card-top"><span className="card-kicker">YOUR LINK, YOUR STORY</span><span className="share-star">✳</span></div><h2>Make it easy<br />to find you.</h2><p>Your SkillFolio is ready when you are. Share it with recruiters, collaborators, or anyone curious about your work.</p><div className="share-url"><span>{shareUrl.replace(/^https?:\/\//, "")}</span><button onClick={async () => { try { await navigator.clipboard.writeText(shareUrl); setNotice("Your SkillFolio link is copied."); setError(""); } catch { setError("Could not copy the link. Select and copy it instead."); } }} aria-label="Copy share link">▢</button></div><Link className="share-preview" href={`/skillfolio/hireme/${encodeURIComponent(profile.user_name)}`} target="_blank">See your public page <span>↗</span></Link></section></div></div><footer className="dashboard-footer">YOUR WORK, WITH ROOM TO BREATHE. <span>SKILLFOLIO © 2026</span></footer></div></section></main>;
}
