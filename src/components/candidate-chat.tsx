"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Brand } from "@/components/brand";
import { DeveloperContact } from "@/components/developer-contact";
import { api, ApiRequestError, type PublicUser } from "@/lib/api";

type Message = {
  role: "assistant" | "visitor";
  text: string;
  sources?: string[];
};

const profileLoadingMessage = "I’m getting ready for your questions. Just a moment…";

function ProfileAvatar({
  profile,
  fallback,
  className,
}: {
  profile: PublicUser | null;
  fallback: string;
  className: string;
}) {
  if (profile?.profile_pic) {
    return (
      <img
        className={`${className} profile-photo`}
        src={profile.profile_pic}
        alt={`${profile.first_name} ${profile.last_name}`.trim()}
      />
    );
  }

  return <div className={className}>{fallback}</div>;
}

export function CandidateChat({ userName }: { userName: string }) {
  const [profile, setProfile] = useState<PublicUser | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: profileLoadingMessage,
    },
  ]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [userNotFound, setUserNotFound] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const fullName = profile
    ? `${profile.first_name} ${profile.last_name}`.trim()
    : userName;

  useEffect(() => {
    let active = true;
    setProfile(null);
    setProfileReady(false);
    setUserNotFound(false);
    setMessages([{ role: "assistant", text: profileLoadingMessage }]);

    async function loadPublicProfile() {
      try {
        const publicProfile = await api.getPublicUser(userName);
        if (!active) return;

        setUserNotFound(false);
        setProfile(publicProfile);
        setProfileReady(true);
        const name = `${publicProfile.first_name} ${publicProfile.last_name}`.trim();
        setMessages((current) => {
          if (current.length !== 1 || current[0].role !== "assistant") return current;
          return [
            {
              ...current[0],
              text: `Hi, I’m ${name || publicProfile.user_name}’s profile assistant. How can I help you?`,
            },
          ];
        });
      } catch (cause) {
        if (active && cause instanceof ApiRequestError && cause.code === "not_found") {
          setUserNotFound(true);
          return;
        }

        // Keep the username and initials fallback if the public profile is unavailable.
      }
    }

    void loadPublicProfile();
    return () => {
      active = false;
    };
  }, [userName]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = query.trim();
    if (!text || busy || !profileReady) return;

    setQuery("");
    setError("");
    setMessages((current) => [...current, { role: "visitor", text }]);
    setBusy(true);

    try {
      const response = await api.queryKnowledge({ user_name: userName, query: text });
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: response.answer,
          sources: response.matched_types,
        },
      ]);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Your question couldn’t be sent. Try again in a moment.",
      );
      setMessages((current) => current.slice(0, -1));
      setQuery(text);
    } finally {
      setBusy(false);
    }
  }

  if (userNotFound) {
    return (
      <main className="public-page public-not-found">
        <header className="public-header">
          <Brand />
          <Link href="/register" className="public-create-link">
            Create your own <span aria-hidden="true">↗</span>
          </Link>
        </header>
        <section className="public-not-found-content" aria-labelledby="not-found-title">
          <span className="public-spark" aria-hidden="true">✳</span>
          <span className="card-kicker">PROFILE UNAVAILABLE</span>
          <h1 id="not-found-title">No such user exists</h1>
          <p>We couldn’t find a SkillFolio profile for @{userName}.</p>
          <Link href="/" className="button button-dark">Back to SkillFolio <span>↗</span></Link>
        </section>
        <footer className="public-footer">
          <span>SKILLFOLIO · A MORE HUMAN WAY TO SHARE YOUR WORK</span>
          <DeveloperContact />
        </footer>
      </main>
    );
  }

  return (
    <main className="public-page">
      <header className="public-header">
        <Brand />
        <div className="public-header-label">
          <span className="online-dot" /> A SKILLFOLIO PROFILE
        </div>
        <Link href="/register" className="public-create-link">
          Create your own <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <div className="public-chat-layout">
        <aside className="public-intro">
          <span className="public-spark">✳</span>
          <span className="card-kicker">A LITTLE MORE CONTEXT</span>
          <h1>
            Get to know
            <br />
            <em>{fullName}.</em>
          </h1>
          <p>
            Ask about their experience, skills, education, or the work they’re
            proud of.
          </p>
          <div className="suggestion-label">A FEW PLACES TO START</div>
          <div className="suggestions">
            <span>What experience do they have?</span>
            <span>What are their strongest skills?</span>
            <span>Tell me about their recent work</span>
          </div>
          <div className="public-note">
            Answers are based on the work and experience {fullName} chose to
            share.
          </div>
        </aside>

        <section className="chat-panel" aria-label={`${fullName} profile conversation`}>
          <div className="chat-panel-head">
            <div className="candidate-avatar-wrap">
              <ProfileAvatar
                profile={profile}
                fallback={fullName.slice(0, 1).toUpperCase()}
                className="candidate-avatar"
              />
              <span className="online-dot" />
            </div>
            <div>
              <b>{fullName}</b>
              <small>SkillFolio profile assistant</small>
            </div>
            <span className="chat-panel-menu">•••</span>
          </div>

          <div className="conversation" aria-live="polite">
            {messages.map((message, index) => (
              <div
                className={`conversation-row ${message.role === "visitor" ? "from-visitor" : "from-assistant"}`}
                key={`${message.role}-${index}`}
              >
                {message.role === "assistant" ? (
                  <ProfileAvatar
                    profile={profile}
                    fallback="✳"
                    className="conversation-avatar"
                  />
                ) : (
                  <div className="conversation-avatar visitor-avatar">Y</div>
                )}
                <div className="conversation-body">
                  <small>
                    {message.role === "assistant"
                      ? `${fullName.toUpperCase()}’S ASSISTANT`
                      : "YOU"}
                  </small>
                  <div className="conversation-bubble">{message.text}</div>
                  {message.sources && message.sources.length > 0 && (
                    <div className="answer-sources">
                      ABOUT{" "}
                      {message.sources.map((type) => (
                        <span key={type}>
                          {type.replace(/([A-Z])/g, " $1").trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {busy && (
              <div className="conversation-row from-assistant">
                <ProfileAvatar
                  profile={profile}
                  fallback="✳"
                  className="conversation-avatar"
                />
                <div className="conversation-body">
                  <small>{fullName.toUpperCase()}’S ASSISTANT</small>
                  <div className="typing-indicator">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form className="chat-composer" onSubmit={sendMessage}>
            <textarea
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Ask about ${fullName}’s work…`}
              rows={2}
              maxLength={2000}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <div className="composer-bottom">
              <span>{error || "Answers grounded in the profile they shared."}</span>
              <button
                type="submit"
                disabled={busy || !profileReady || !query.trim()}
                aria-label="Send question"
              >
                ↑
              </button>
            </div>
          </form>
        </section>
      </div>

      <footer className="public-footer">
        <span>SKILLFOLIO · A MORE HUMAN WAY TO SHARE YOUR WORK</span>
        <DeveloperContact />
      </footer>
    </main>
  );
}
