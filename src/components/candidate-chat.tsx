"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Brand } from "@/components/brand";

type Message = { role: "assistant" | "visitor"; text: string; sources?: string[] };

export function CandidateChat({ userName }: { userName: string }) {
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", text: `Hi, I’m ${userName}’s profile assistant. How can I help you?` }]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), [messages, busy]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = query.trim();
    if (!text || busy) return;
    setQuery(""); setError(""); setMessages((current) => [...current, { role: "visitor", text }]); setBusy(true);
    try {
      const response = await api.queryKnowledge({ user_name: userName, query: text });
      setMessages((current) => [...current, { role: "assistant", text: response.answer, sources: response.matched_types }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your question couldn’t be sent. Try again in a moment.");
      setMessages((current) => current.slice(0, -1)); setQuery(text);
    } finally { setBusy(false); }
  }

  return <main className="public-page"><header className="public-header"><Brand /><div className="public-header-label"><span className="online-dot" /> A SKILLFOLIO PROFILE</div><Link href="/" className="public-powered">Made with <b>skillfolio.</b></Link></header><div className="public-chat-layout"><aside className="public-intro"><span className="public-spark">✳</span><span className="card-kicker">A LITTLE MORE CONTEXT</span><h1>Get to know<br /><em>{userName}.</em></h1><p>Ask about their experience, skills, education, or the work they’re proud of.</p><div className="suggestion-label">A FEW PLACES TO START</div><div className="suggestions"><span>What experience do they have?</span><span>What are their strongest skills?</span><span>Tell me about their recent work</span></div><div className="public-note">Answers are based on the work and experience {userName} chose to share.</div></aside><section className="chat-panel" aria-label={`${userName} profile conversation`}><div className="chat-panel-head"><div className="candidate-avatar">{userName.slice(0, 1).toUpperCase()}<span className="online-dot" /></div><div><b>{userName}</b><small>SkillFolio profile assistant</small></div><span className="chat-panel-menu">•••</span></div><div className="conversation" aria-live="polite">{messages.map((message, index) => <div className={`conversation-row ${message.role === "visitor" ? "from-visitor" : "from-assistant"}`} key={`${message.role}-${index}`}><div className="conversation-avatar">{message.role === "assistant" ? "✳" : "Y"}</div><div className="conversation-body"><small>{message.role === "assistant" ? `${userName.toUpperCase()}’S ASSISTANT` : "YOU"}</small><div className="conversation-bubble">{message.text}</div>{message.sources && message.sources.length > 0 && <div className="answer-sources">ABOUT {message.sources.map((type) => <span key={type}>{type.replace(/([A-Z])/g, " $1").trim()}</span>)}</div>}</div></div>)}{busy && <div className="conversation-row from-assistant"><div className="conversation-avatar">✳</div><div className="conversation-body"><small>{userName.toUpperCase()}’S ASSISTANT</small><div className="typing-indicator"><span /><span /><span /></div></div></div>}<div ref={bottomRef} /></div><form className="chat-composer" onSubmit={sendMessage}><textarea value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Ask about ${userName}’s work…`} rows={2} maxLength={2000} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} /><div className="composer-bottom"><span>{error || "Answers grounded in the profile they shared."}</span><button type="submit" disabled={busy || !query.trim()} aria-label="Send question">↑</button></div></form></section></div><footer className="public-footer"><span>SKILLFOLIO · A MORE HUMAN WAY TO SHARE YOUR WORK</span><Link href="/register">Create yours ↗</Link></footer></main>;
}
