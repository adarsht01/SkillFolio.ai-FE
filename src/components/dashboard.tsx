"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, KnowledgeSource, User } from "@/lib/api";
import { clearSession, readSession, Session } from "@/lib/session";
import { Brand } from "@/components/brand";
import { DeveloperContact } from "@/components/developer-contact";

const statusLabel: Record<KnowledgeSource["status"], string> = { uploaded: "Queued", in_progress: "Processing", success: "Ready", failed: "Failed" };
const keyStateFor = (username: string) => `skillfolio.key-state.${username}`;

export function Dashboard() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState(true);
  const [updatingSourceId, setUpdatingSourceId] = useState<string | null>(null);
  const [deletingSourceId, setDeletingSourceId] = useState<string | null>(null);
  const [provider, setProvider] = useState<"openai" | "groq">("openai");
  const [key, setKey] = useState("");
  const [configuredProvider, setConfiguredProvider] = useState<"openai" | "groq" | null>(null);
  const [hasConfiguredApiKey, setHasConfiguredApiKey] = useState(false);
  const [editingKey, setEditingKey] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [llmError, setLlmError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);
  const [failedProfilePic, setFailedProfilePic] = useState<string | null>(null);
  const [profile, setProfile] = useState<User | null>(null);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [shareFeedback, setShareFeedback] = useState("");
  const [canNativeShare, setCanNativeShare] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const activeSession = readSession();
    if (!activeSession) { router.replace("/login"); return; }
    let active = true;
    setSession(activeSession);
    setProfile(activeSession.user);
    api.getPublicUser(activeSession.user.user_name)
      .then((publicProfile) => {
        if (active) {
          setProfile((current) => current ? { ...current, ...publicProfile } : current);
          setHasConfiguredApiKey(publicProfile.api_key_configure);
          setEditingKey(!publicProfile.api_key_configure);
        }
      })
      .catch(() => { /* Keep the cached profile if the public lookup is temporarily unavailable. */ });
    api.getCurrentUser(activeSession.accessToken)
      .then((currentUser) => {
        if (active) setLlmError(currentUser.llm_error ?? null);
      })
      .catch(() => { /* Private assistant status is best-effort during dashboard startup. */ });
    try {
      const keyState = window.localStorage.getItem(keyStateFor(activeSession.user.user_name));
      if (keyState) {
        const saved = JSON.parse(keyState) as { provider?: "openai" | "groq"; configured?: boolean };
        if (saved.provider === "openai" || saved.provider === "groq") setProvider(saved.provider);
        if (saved.configured && (saved.provider === "openai" || saved.provider === "groq")) {
          setConfiguredProvider(saved.provider);
          setEditingKey(false);
        } else {
          setEditingKey(true);
        }
      }
    } catch { /* A stale local preference should never prevent workspace access. */ }
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    if (!profile) return;
    setShareUrl(new URL(`/skillfolio/hireme/${encodeURIComponent(profile.user_name)}`, window.location.origin).toString());
  }, [profile?.user_name]);

  useEffect(() => {
    setCanNativeShare(typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (!shareMenuOpen) return;

    function dismissShareMenu(event: PointerEvent) {
      if (!shareMenuRef.current?.contains(event.target as Node)) setShareMenuOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setShareMenuOpen(false);
    }

    document.addEventListener("pointerdown", dismissShareMenu);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissShareMenu);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [shareMenuOpen]);

  const accessToken = session?.accessToken;

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    setSourcesLoading(true);

    api.getSources(accessToken)
      .then((items) => {
        if (active) setSources(items);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load your sources.");
      })
      .finally(() => {
        if (active) setSourcesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  useEffect(() => {
    if (!session) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    sources.filter((source) => source.status === "uploaded" || source.status === "in_progress").forEach((source) => {
      const timer = setTimeout(async () => {
        try {
          const updated = await api.getSource(source.id, session.accessToken);
          setSources((current) => current.map((item) => item.id === updated.id
            ? { ...item, ...updated, is_active: updated.is_active ?? item.is_active, source_type: updated.source_type ?? item.source_type }
            : item));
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
      setSources((current) => [{ ...source, source_type: "file", is_active: true }, ...current]);
      setNotice(`${file.name} added. We’re getting it ready.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not upload this file."); }
    finally { setBusy(false); }
  }

  function updateAdditionalInfo(value: string) {
    const words = value.trim().split(/\s+/).filter(Boolean);
    setAdditionalInfo(words.length > 100 ? words.slice(0, 100).join(" ") : value);
  }

  async function submitAdditionalInfo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !additionalInfo.trim()) return;
    setError(""); setNotice(""); setBusy(true);
    try {
      const body = new FormData();
      body.append("text", additionalInfo.trim());
      const source = await api.uploadSource(body, session.accessToken);
      setSources((current) => [{ ...source, source_type: "manual", is_active: true }, ...current]);
      setAdditionalInfo("");
      setNotice("Additional information added. We’re getting it ready.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this information."); }
    finally { setBusy(false); }
  }

  async function saveKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!session) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api.configureKey({ provider, api_key: key }, session.accessToken);
      setLlmError(null);
      let apiKeyConfigured = result.configured || (configuredProvider !== null && configuredProvider !== provider);
      try {
        const publicProfile = await api.getPublicUser(session.user.user_name);
        setProfile((current) => current ? { ...current, ...publicProfile } : current);
        apiKeyConfigured = publicProfile.api_key_configure;
      } catch { /* The key update succeeded; retain the best available configured state. */ }
      setHasConfiguredApiKey(apiKeyConfigured);
      setConfiguredProvider(apiKeyConfigured ? (result.configured ? provider : configuredProvider) : null);
      setKey("");
      window.localStorage.setItem(keyStateFor(session.user.user_name), JSON.stringify({ provider: apiKeyConfigured ? (result.configured ? provider : configuredProvider) : provider, configured: apiKeyConfigured }));
      setEditingKey(!apiKeyConfigured);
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
    if ([...body.keys()].length === 0) {
      setNotice("Your profile is up to date.");
      setEditingProfile(false);
      return;
    }
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await api.updateProfile(body, session.accessToken);
      // The authenticated update response may contain the storage key instead
      // of the signed URL the browser needs to render the image.
      let updatedProfile = { ...updated, profile_pic: profile?.profile_pic ?? null };
      try {
        const publicProfile = await api.getPublicUser(updated.user_name);
        updatedProfile = { ...updated, ...publicProfile };
      } catch { /* The profile update succeeded; keep the last renderable photo URL. */ }
      const nextSession = { ...session, user: updatedProfile }; window.localStorage.setItem("skillfolio.session", JSON.stringify(nextSession));
      setSession(nextSession); setProfile(updatedProfile); setNotice("Profile details saved."); setEditingProfile(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update your profile."); }
    finally { setBusy(false); }
  }

  async function retrySource(id: string) {
    if (!session) return;
    try {
      const updated = await api.retrySource(id, session.accessToken);
      setSources((current) => current.map((item) => item.id === id
        ? { ...item, ...updated, is_active: updated.is_active ?? item.is_active, source_type: updated.source_type ?? item.source_type }
        : item));
      setError("");
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not retry this file."); }
  }

  async function toggleSource(source: KnowledgeSource) {
    if (!session || updatingSourceId) return;
    const previousValue = source.is_active ?? true;
    const nextValue = !previousValue;
    setUpdatingSourceId(source.id);
    setSources((current) => current.map((item) => item.id === source.id ? { ...item, is_active: nextValue } : item));
    setError("");
    try {
      const result = await api.setSourceActive(source.id, nextValue, session.accessToken);
      setSources((current) => current.map((item) => item.id === source.id
        ? { ...item, is_active: result.is_active ?? nextValue }
        : item));
    } catch (cause) {
      setSources((current) => current.map((item) => item.id === source.id ? { ...item, is_active: previousValue } : item));
      setError(cause instanceof Error ? cause.message : "Could not update this source.");
    } finally {
      setUpdatingSourceId(null);
    }
  }

  async function deleteSource(source: KnowledgeSource) {
    if (!session || deletingSourceId || updatingSourceId === source.id) return;
    const name = source.file_name || "this source";
    if (!window.confirm(`Delete ${name} and its extracted knowledge? This cannot be undone.`)) return;
    setDeletingSourceId(source.id);
    setError("");
    setNotice("");
    try {
      await api.deleteSource(source.id, session.accessToken);
      setSources((current) => current.filter((item) => item.id !== source.id));
      setNotice(`${name} was deleted.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this source.");
    } finally {
      setDeletingSourceId(null);
    }
  }

  function signOut() { clearSession(); router.push("/"); }
  if (!session || !profile) return <div className="page-loading">Opening your workspace…</div>;
  const profileFirstName = profile.first_name;

  async function copyProfileLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareFeedback("Profile link copied.");
    } catch {
      setShareFeedback("Couldn’t copy the link. Try email or another share option.");
    }
  }

  function emailProfileLink() {
    const subject = `${profileFirstName}'s SkillFolio profile`;
    const body = `Take a look at ${profileFirstName}'s public profile: ${shareUrl}`;
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  async function shareProfileLink() {
    try {
      await navigator.share({
        title: `${profileFirstName}'s SkillFolio profile`,
        text: `Take a look at ${profileFirstName}'s public profile.`,
        url: shareUrl,
      });
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") return;
      setShareFeedback("Couldn’t open the share options. Copy the link or email it instead.");
    }
  }

  return (
    <main className="dashboard-shell">
      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-brand">
            <Brand />
            <span className="topbar-divider" />
            <div>
              <span className="topbar-overline">YOUR WORKSPACE</span>
              <b>Profile studio</b>
            </div>
          </div>
          <div className="dashboard-topbar-actions">
            <div className="dashboard-account">
              <span className="user-avatar">{profile.first_name.slice(0, 1).toUpperCase()}</span>
              <span>{profile.first_name} {profile.last_name}</span>
            </div>
            <button className="dashboard-signout" onClick={signOut}>Sign out</button>
            <span className={`preview-action ${hasConfiguredApiKey ? "" : "preview-action-disabled"}`} tabIndex={hasConfiguredApiKey ? undefined : 0}>
              {hasConfiguredApiKey ? (
                <div className="dashboard-share" ref={shareMenuRef}>
                  <button
                    className="button button-dark button-small dashboard-share-trigger"
                    type="button"
                    aria-haspopup="dialog"
                    aria-expanded={shareMenuOpen}
                    onClick={() => { setShareMenuOpen((open) => !open); setShareFeedback(""); }}
                  >
                    My Profile
                    <svg className="dashboard-profile-icon" viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="8" r="3.25" />
                      <path d="M5.5 20c.8-3.5 3.2-5.3 6.5-5.3s5.7 1.8 6.5 5.3" />
                    </svg>
                  </button>
                  {shareMenuOpen && (
                    <div className="dashboard-share-popover" role="dialog" aria-label="Profile actions">
                      <Link
                        className="button button-dark button-small dashboard-chatbot-link"
                        href={`/skillfolio/hireme/${encodeURIComponent(profile.user_name)}`}
                        target="_blank"
                        onClick={() => setShareMenuOpen(false)}
                      >
                        Chatbot <span>↗</span>
                      </Link>
                      <div className="dashboard-share-icon-row" aria-label="Share profile">
                        <button type="button" onClick={copyProfileLink} disabled={!shareUrl} aria-label="Copy profile link" title="Copy link">
                          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8V4h12v12h-4M4 8h12v12H4z" /></svg>
                        </button>
                        <button type="button" onClick={emailProfileLink} disabled={!shareUrl} aria-label="Email profile link" title="Email link">
                          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM3 6l9 7 9-7" /></svg>
                        </button>
                        {canNativeShare && (
                          <button type="button" onClick={shareProfileLink} disabled={!shareUrl} aria-label="More share options" title="More share options">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M5 13v7h14v-7" /></svg>
                          </button>
                        )}
                      </div>
                      {shareFeedback && <span className="dashboard-share-feedback" role="status">{shareFeedback}</span>}
                    </div>
                  )}
                </div>
              ) : (
                <button className="button button-dark button-small" type="button" disabled>
                  My Profile
                  <svg className="dashboard-profile-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="8" r="3.25" />
                    <path d="M5.5 20c.8-3.5 3.2-5.3 6.5-5.3s5.7 1.8 6.5 5.3" />
                  </svg>
                </button>
              )}
              {!hasConfiguredApiKey && <span className="preview-tooltip" role="tooltip">Please configure your API key to open your chatbot.</span>}
            </span>
          </div>
        </header>

        <div className="dashboard-content">
          <div className="dash-welcome">
            <div>
              <div className="eyebrow"><span className="eyebrow-dot" /> YOUR PROFILE, IN PROGRESS</div>
              <h1>Make room for<br /><em>the whole story.</em></h1>
              <p>Add the work that shaped you, then share your page with the people who should know it.</p>
            </div>
            <div className="dash-art">✳<span>✳</span><small>PROFILE<br />STUDIO</small></div>
          </div>

          {(notice || error) && (
            <div className={error ? "notice notice-error" : "notice"} role="status">
              {error || notice}
              <button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss">×</button>
            </div>
          )}
          {llmError && (
            <div className="notice notice-error llm-rate-limit-notice" role="alert">
              <div>
                <strong>AI provider limit reached</strong>
                <p>{llmError}</p>
              </div>
              <a href="#ai-settings">Change or upgrade your API key <span>↗</span></a>
            </div>
          )}

          <div className="dashboard-columns">
            <div className="dash-column">
              <section className="dash-card" id="knowledge">
                <div className="card-heading">
                  <div><span className="card-kicker">01 / YOUR KNOWLEDGE</span><h2>Bring in your work</h2></div>
                  <span className="card-number">{String(sources.length).padStart(2, "0")}</span>
                </div>
                <p className="card-copy">Give your profile the context behind your experience. PDFs and DOCX files, up to 20 MB.</p>
                <label className="upload-zone">
                  <input
                    type="file"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={uploadFile}
                    disabled={busy}
                  />
                  <span className="upload-plus">＋</span>
                  <b>{busy ? "Working on it…" : "Drop a file, or browse"}</b>
                  <small>PDF or DOCX · up to 20 MB</small>
                </label>
                <form className="additional-info" onSubmit={submitAdditionalInfo}>
                  <label className="additional-info-label" htmlFor="additional-info">Additional information</label>
                  <p className="additional-info-copy">Add details that may not appear in your resume, such as compensation and location preferences.</p>
                  <textarea
                    id="additional-info"
                    value={additionalInfo}
                    onChange={(event) => updateAdditionalInfo(event.target.value)}
                    placeholder={"My preferred location is Delhi\nI am available to relocate\nMy expected salary is negotiable\nCurrent CTC: 18 LPA; expected CTC: 24 LPA"}
                    rows={5}
                    disabled={busy}
                    aria-describedby="additional-info-hints additional-info-count"
                  />
                  <div className="additional-info-footer">
                    <small id="additional-info-hints">Up to 100 words. We’ll add these details to your knowledge base.</small>
                    <span id="additional-info-count">{additionalInfo.trim() ? additionalInfo.trim().split(/\s+/).filter(Boolean).length : 0}/100</span>
                  </div>
                  <button className="button button-dark full-button" type="submit" disabled={busy || !additionalInfo.trim()}>
                    {busy ? "Saving…" : "Add information"}<span>↗</span>
                  </button>
                </form>
              </section>

              <section className="dash-card" id="settings">
                <div className="card-heading">
                  <div><span className="card-kicker">02 / PERSONALIZE</span><h2>Your profile details</h2></div>
                  {editingProfile ? (
                    <button className="text-button profile-cancel" type="button" onClick={() => setEditingProfile(false)}>Cancel</button>
                  ) : (
                    <button className="button button-outline profile-edit" type="button" onClick={() => { setError(""); setNotice(""); setEditingProfile(true); }}>Edit details</button>
                  )}
                </div>
                <p className="card-copy">The basics people see when they land on your page.</p>
                {editingProfile ? (
                  <form onSubmit={saveProfile} className="profile-form">
                    <div className="field-row">
                      <label className="field"><span>First name</span><input name="first_name" defaultValue={profile.first_name} autoComplete="given-name" /></label>
                      <label className="field"><span>Last name</span><input name="last_name" defaultValue={profile.last_name} autoComplete="family-name" /></label>
                    </div>
                    <label className="field"><span>Username <small>· your public link</small></span><input name="user_name" defaultValue={profile.user_name} autoComplete="username" /></label>
                    <label className="field"><span>Profile photo <small>· optional, up to 5 MB</small></span><input className="file-input" name="profile_pic" type="file" accept="image/jpeg,image/png,image/webp" /></label>
                    <button className="button button-dark profile-save" type="submit" disabled={busy}>{busy ? "Saving…" : "Save details"}</button>
                  </form>
                ) : (
                  <div className="profile-summary">
                    {profile.profile_pic && failedProfilePic !== profile.profile_pic ? (
                      <img
                        className="profile-summary-photo"
                        src={profile.profile_pic}
                        alt={`${profile.first_name} ${profile.last_name}`}
                        onError={(event) => setFailedProfilePic(event.currentTarget.getAttribute("src"))}
                      />
                    ) : (
                      <span className="profile-summary-photo profile-summary-fallback" aria-label="Profile photo unavailable">
                        {profile.first_name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <dl className="profile-summary-details">
                      <div><dt>Name</dt><dd>{profile.first_name} {profile.last_name}</dd></div>
                      <div><dt>Username</dt><dd>@{profile.user_name}</dd></div>
                      <div><dt>Profile photo</dt><dd>{!profile.profile_pic ? "Not added" : failedProfilePic === profile.profile_pic ? "Unavailable" : "Added"}</dd></div>
                    </dl>
                  </div>
                )}
              </section>
            </div>

            <div className="dash-column">
              <section className="dash-card key-card" id="ai-settings">
                <div className="card-heading">
                  <div><span className="card-kicker">03 / POWER YOUR PAGE</span><h2>Connect your AI</h2></div>
                  {hasConfiguredApiKey && !editingKey ? (
                    <button className="button button-outline key-edit" type="button" onClick={() => { setError(""); setNotice(""); setEditingKey(true); }}>Edit</button>
                  ) : <span className="key-icon">⌘</span>}
                </div>
                <p className="card-copy">Choose a provider and add an API key. It stays in your SkillFolio account and is never shown here again.</p>
                {hasConfiguredApiKey && !editingKey ? (
                  <div className="key-summary">
                    <div className="key-state key-ready"><span />AI provider key configured</div>
                    <p>Your key is stored securely and hidden from this page.</p>
                  </div>
                ) : (
                  <form onSubmit={saveKey} className="form-stack key-form">
                    <label className="field">
                      <span>Provider</span>
                      <select value={provider} onChange={(event) => setProvider(event.target.value as "openai" | "groq")}>
                        <option value="openai">OpenAI</option>
                        <option value="groq">Groq</option>
                      </select>
                    </label>
                    <label className="field">
                      <span className="key-field-label">
                        API key
                        {provider === "groq" && (
                          <details className="key-help">
                            <summary aria-label="How to get a Groq API key" title="How to get a Groq API key">i</summary>
                            <div className="key-help-popover">
                              <b>Get a Groq API key</b>
                              <ol>
                                <li>Sign in to GroqCloud.</li>
                                <li>Open API Keys and create a key.</li>
                                <li>Copy it, then paste it here and save.</li>
                              </ol>
                              <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">
                                Open Groq API Keys <span aria-hidden="true">↗</span>
                              </a>
                            </div>
                          </details>
                        )}
                      </span>
                      <input type="password" value={key} onChange={(event) => setKey(event.target.value)} placeholder={configuredProvider === provider ? "Key saved · enter to replace" : "Paste your provider key"} autoComplete="off" />
                    </label>
                    <div className="key-form-actions">
                      <button className="button button-dark full-button" type="submit" disabled={busy || (!key && configuredProvider !== provider)}>
                        {busy ? "Saving…" : configuredProvider === provider && !key ? "Clear saved key" : "Save key securely"}<span>↗</span>
                      </button>
                      {hasConfiguredApiKey && <button className="text-button key-cancel" type="button" onClick={() => { setKey(""); if (configuredProvider) setProvider(configuredProvider); setEditingKey(false); }}>Cancel</button>}
                    </div>
                    <div className={`key-state ${configuredProvider === provider ? "key-ready" : ""}`}>
                      <span />{configuredProvider === provider ? "Provider key configured" : "No provider key configured"}
                    </div>
                  </form>
                )}
              </section>

              <section className="dash-card source-manager" aria-labelledby="sources-heading">
                <div className="card-heading">
                  <div><span className="card-kicker">YOUR KNOWLEDGE BASE</span><h2 id="sources-heading">Sources</h2></div>
                  <span className="source-count">{sources.length} {sources.length === 1 ? "SOURCE" : "SOURCES"}</span>
                </div>
                <p className="card-copy">Choose which files the public profile can use when answering questions.</p>

                {sourcesLoading ? (
                  <p className="source-list-message">Loading your sources…</p>
                ) : sources.length === 0 ? (
                  <div className="source-empty">
                    <span className="file-icon">▤</span>
                    <p>No sources yet. Upload a PDF or DOCX, or add information to get started.</p>
                    <a href="#knowledge">Upload a document <span>↑</span></a>
                  </div>
                ) : (
                  <div className="managed-source-list">
                    {sources.map((source) => {
                      const isActive = source.is_active ?? true;
                      const isUpdating = updatingSourceId === source.id;
                      return (
                        <article className={`managed-source ${isActive ? "source-active" : "source-inactive"}`} key={source.id}>
                          <span className="file-icon">▤</span>
                          <div className="managed-source-info">
                            <div className="managed-source-title">
                              <b title={source.file_name ?? undefined}>{source.file_name || (source.source_type === "manual" ? "Additional information" : "Untitled source")}</b>
                              {source.source_type === "manual" && source.additional_information && (
                                <span className="additional-info-preview">
                                  <span className="additional-info-tooltip" id={`source-info-${source.id}`} role="tooltip">{source.additional_information}</span>
                                  <button type="button" className="additional-info-info" aria-label="Show additional information" aria-describedby={`source-info-${source.id}`}>i</button>
                                </span>
                              )}
                            </div>
                            <span>
                              {(source.source_type ?? "file").toUpperCase()} · {statusLabel[source.status]} · {isActive ? "Active" : "Inactive"}
                              {source.created_at && ` · ${new Date(source.created_at).toLocaleDateString()}`}
                            </span>
                            {source.processing_error && <small className="source-error">{source.processing_error}</small>}
                          </div>
                          {source.status === "failed" && (
                            <button className="text-button source-retry" onClick={() => retrySource(source.id)}>Retry</button>
                          )}
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isActive}
                            aria-label={`${isActive ? "Deactivate" : "Activate"} ${source.file_name || "source"}`}
                            className={`source-toggle ${isActive ? "is-active" : ""}`}
                            onClick={() => toggleSource(source)}
                            disabled={Boolean(updatingSourceId) || deletingSourceId === source.id}
                          >
                            <span />
                          </button>
                          <button
                            type="button"
                            className="text-button source-delete"
                            onClick={() => deleteSource(source)}
                            disabled={deletingSourceId === source.id || updatingSourceId === source.id}
                            aria-label={`Delete ${source.file_name || "source"}`}
                          >
                            {deletingSourceId === source.id ? "Deleting…" : "Delete"}
                          </button>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
          <footer className="dashboard-footer"><span>YOUR WORK, WITH ROOM TO BREATHE.</span><DeveloperContact /><span>SKILLFOLIO © 2026</span></footer>
        </div>
      </section>
    </main>
  );
}
