const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

export type ApiError = { error?: { code?: string; message?: string; details?: unknown[] } };

export class ApiRequestError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiRequestError("Could not reach SkillFolio. Check that the API is running and try again.", 0);
  }

  if (!response.ok) {
    let message = `Request failed (${response.status}). Please try again.`;
    let code: string | undefined;
    try {
      const body = (await response.json()) as ApiError;
      message = body.error?.message ?? message;
      code = body.error?.code;
    } catch {
      // Keep the useful status message when the API response is not JSON.
    }
    throw new ApiRequestError(message, response.status, code);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export type User = {
  id: string;
  user_name: string;
  first_name: string;
  last_name: string;
  profile_pic: string | null;
  llm_error?: string | null;
};

export type PublicUser = Pick<User, "user_name" | "first_name" | "last_name" | "profile_pic"> & {
  api_key_configure: boolean;
};

export type KnowledgeSource = {
  id: string;
  source_type?: string;
  file_name: string | null;
  additional_information?: string | null;
  status: "uploaded" | "in_progress" | "success" | "failed";
  created_at: string;
  is_active?: boolean;
  processing_error: string | null;
};

export const api = {
  getPublicUser: (username: string) =>
    request<PublicUser>(`/users/public/${encodeURIComponent(username)}`),
  getCurrentUser: (token: string) => request<User>("/users/me", {}, token),
  checkUsername: (username: string) => request<{ username: string; exists: boolean }>(`/auth/check-username?username=${encodeURIComponent(username)}`),
  register: (body: { user_name: string; first_name: string; last_name: string; password: string }) =>
    request<User>("/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body: { user_name: string; password: string }) =>
    request<{ accessToken: string; token_type: string; expires_in: number }>("/login", { method: "POST", body: JSON.stringify(body) }),
  updateProfile: (body: FormData, token: string) =>
    request<User>("/users", { method: "PUT", body }, token),
  configureKey: (body: { provider: "openai" | "groq"; api_key: string }, token: string) =>
    request<{ provider: string; configured: boolean }>("/llmkey", { method: "PUT", body: JSON.stringify(body) }, token),
  uploadSource: (body: FormData, token: string) =>
    request<KnowledgeSource>("/knowledge/sources/upload", { method: "POST", body }, token),
  getSources: (token: string) =>
    request<KnowledgeSource[]>("/knowledge/sources", {}, token),
  getSource: (id: string, token: string) => request<KnowledgeSource>(`/knowledge/sources/${encodeURIComponent(id)}`, {}, token),
  setSourceActive: (id: string, isActive: boolean, token: string) =>
    request<{ is_active?: boolean }>(`/knowledge/sources/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: isActive }),
    }, token),
  deleteSource: (id: string, token: string) =>
    request<void>(`/knowledge/sources/${encodeURIComponent(id)}`, { method: "DELETE" }, token),
  retrySource: (id: string, token: string) => request<KnowledgeSource>(`/knowledge/sources/${encodeURIComponent(id)}/retry`, { method: "POST" }, token),
  queryKnowledge: (body: { user_name: string; query: string }) =>
    request<{ status: "answered" | "out_of_scope" | "no_information"; answer: string; matched_types: string[] }>("/knowledge/query", { method: "POST", body: JSON.stringify(body) }),
};
