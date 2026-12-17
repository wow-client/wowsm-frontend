import { clearToken, getToken } from "./token";

export { clearToken, getToken, setToken } from "./token";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE}${path}`, { ...init, headers, cache: "no-store" });
  if (response.status === 401) {
    clearToken();
    // Hard redirect is intentional here: this utility runs outside the React tree
    // and must drop the expired session before any component renders again.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (typeof window !== "undefined") window.location.assign("/login");
    throw new ApiError(401, "Sessão expirada");
  }
  if (!response.ok) {
    let message = `Erro ${response.status}`;
    try {
      const body = await response.json();
      message = body.message || body.error || message;
    } catch {
      // ignore
    }
    throw new ApiError(response.status, message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  login: (username: string, password: string) =>
    apiFetch<{ token: string; username: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  dashboard: () => apiFetch<import("./types").DashboardSummary>("/dashboard/summary"),
  config: (type: string) => apiFetch<import("./types").ConfigDocument>(`/config/${type}`),
  saveConfig: (type: string, changes: { key: string; value: string }[]) =>
    apiFetch<import("./types").ConfigDocument>(`/config/${type}`, {
      method: "PUT",
      body: JSON.stringify({ changes }),
    }),
  presets: (type: string) => apiFetch<import("./types").ConfigPreset[]>(`/config/${type}/presets`),
  applyPreset: (type: string, presetId: string) =>
    apiFetch<import("./types").ConfigDocument>(`/config/${type}/presets/${presetId}/apply`, { method: "POST" }),
  rawConfig: (type: string) => apiFetch<{ type: string; path: string; content: string }>(`/config/${type}/raw`),
  saveRawConfig: (type: string, content: string) =>
    apiFetch<{ type: string; path: string; content: string }>(`/config/${type}/raw`, {
      method: "PUT",
      body: JSON.stringify({ content }),
    }),
  accounts: (search = "") => apiFetch<import("./types").Account[]>(`/accounts${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  createAccount: (data: Record<string, unknown>) =>
    apiFetch<import("./types").Account>("/accounts", { method: "POST", body: JSON.stringify(data) }),
  changePassword: (id: number, password: string) =>
    apiFetch<import("./types").Account>(`/accounts/${id}/password`, { method: "PUT", body: JSON.stringify({ password }) }),
  setGmLevel: (id: number, gmLevel: number, realmId = -1) =>
    apiFetch<import("./types").Account>(`/accounts/${id}/gm-level`, { method: "PUT", body: JSON.stringify({ gmLevel, realmId }) }),
  banAccount: (id: number, reason: string, durationHours: number) =>
    apiFetch<import("./types").Account>(`/accounts/${id}/ban`, {
      method: "POST",
      body: JSON.stringify({ reason, durationHours, bannedBy: "WOWSM" }),
    }),
  unbanAccount: (id: number) => apiFetch<import("./types").Account>(`/accounts/${id}/unban`, { method: "POST" }),
  rules: () => apiFetch<import("./types").ServerRules>("/rules", { headers: { "Content-Type": "application/json" } }),
  saveRules: (rules: import("./types").ServerRules) =>
    apiFetch<import("./types").ServerRules>("/rules", { method: "PUT", body: JSON.stringify(rules) }),
  npcs: (search = "") => apiFetch<import("./types").Npc[]>(`/npcs${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  updateNpc: (entry: number, data: Record<string, unknown>) =>
    apiFetch<import("./types").Npc>(`/npcs/${entry}`, { method: "PUT", body: JSON.stringify(data) }),
  services: () => apiFetch<import("./types").ServiceStatus[]>("/services"),
};
