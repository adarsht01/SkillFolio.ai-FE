import type { User } from "@/lib/api";

const SESSION_KEY = "skillfolio.session";

export type Session = { accessToken: string; user: User };

export function saveSession(session: Session) {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function readSession(): Session | null {
  const stored = window.localStorage.getItem(SESSION_KEY);
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored) as Session;
    if (!parsed.accessToken || !parsed.user?.user_name) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSession() {
  window.localStorage.removeItem(SESSION_KEY);
}
