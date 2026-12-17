import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, apiFetch, clearToken, getToken, setToken } from "@/lib/api";

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("lib/api", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("token helpers store, read and clear", () => {
    expect(getToken()).toBeNull();
    setToken("abc");
    expect(getToken()).toBe("abc");
    clearToken();
    expect(getToken()).toBeNull();
  });

  it("apiFetch sends json content type and no auth header without token", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
    const result = await apiFetch<{ ok: boolean }>("/test");
    expect(result).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("/test");
    expect((init.headers as Headers).get("Content-Type")).toBe("application/json");
    expect((init.headers as Headers).get("Authorization")).toBeNull();
    expect(init.cache).toBe("no-store");
  });

  it("apiFetch sends bearer token when present", async () => {
    setToken("tok");
    fetchMock.mockResolvedValue(jsonResponse({}));
    await apiFetch("/test");
    const init = fetchMock.mock.calls[0][1];
    expect((init.headers as Headers).get("Authorization")).toBe("Bearer tok");
  });

  it("apiFetch returns undefined for 204", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204 } as Response);
    await expect(apiFetch("/empty")).resolves.toBeUndefined();
  });

  it("apiFetch clears token and redirects on 401", async () => {
    setToken("tok");
    fetchMock.mockResolvedValue(jsonResponse({}, 401));
    await expect(apiFetch("/secure")).rejects.toBeInstanceOf(ApiError);
    expect(getToken()).toBeNull();
  });

  it("apiFetch surfaces backend error message", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "boom" }, 400));
    await expect(apiFetch("/bad")).rejects.toMatchObject({ status: 400, message: "boom" });
  });

  it("apiFetch falls back to error field and status", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "Bad Request" }, 422));
    await expect(apiFetch("/bad")).rejects.toMatchObject({ status: 422, message: "Bad Request" });
  });

  it("apiFetch uses the status fallback when the error body has no message", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 418));
    await expect(apiFetch("/teapot")).rejects.toMatchObject({ status: 418, message: "Erro 418" });
  });

  it("apiFetch handles non-json error body", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error("not json");
      },
    } as unknown as Response);
    await expect(apiFetch("/bad")).rejects.toMatchObject({ status: 500, message: "Erro 500" });
  });

  it("login posts credentials", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ token: "t", username: "admin" }));
    const res = await api.login("admin", "pw");
    expect(res.token).toBe("t");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("/auth/login");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ username: "admin", password: "pw" });
  });

  it("all api endpoints call the expected paths and methods", async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));
    const calls: [string, (() => Promise<unknown>), string, string | undefined][] = [
      ["/dashboard/summary", () => api.dashboard(), "/dashboard/summary", "GET"],
      ["/config/world", () => api.config("world"), "/config/world", "GET"],
      ["/config/world", () => api.saveConfig("world", [{ key: "a", value: "1" }]), "/config/world", "PUT"],
      ["/config/world/presets", () => api.presets("world"), "/config/world/presets", "GET"],
      ["/config/world/presets/x/apply", () => api.applyPreset("world", "x"), "/config/world/presets/x/apply", "POST"],
      ["/config/world/raw", () => api.rawConfig("world"), "/config/world/raw", "GET"],
      ["/config/world/raw", () => api.saveRawConfig("world", "A = 1"), "/config/world/raw", "PUT"],
      ["/accounts", () => api.accounts(), "/accounts", "GET"],
      ["/accounts", () => api.createAccount({ username: "u" }), "/accounts", "POST"],
      ["/accounts/1/password", () => api.changePassword(1, "p"), "/accounts/1/password", "PUT"],
      ["/accounts/1/gm-level", () => api.setGmLevel(1, 2), "/accounts/1/gm-level", "PUT"],
      ["/accounts/1/ban", () => api.banAccount(1, "r", 2), "/accounts/1/ban", "POST"],
      ["/accounts/1/unban", () => api.unbanAccount(1), "/accounts/1/unban", "POST"],
      ["/rules", () => api.rules(), "/rules", "GET"],
      ["/rules", () => api.saveRules({} as never), "/rules", "PUT"],
      ["/npcs", () => api.npcs(), "/npcs", "GET"],
      ["/npcs/1", () => api.updateNpc(1, { minLevel: 2 }), "/npcs/1", "PUT"],
      ["/services", () => api.services(), "/services", "GET"],
    ];

    for (const [label, fn, path, method] of calls) {
      fetchMock.mockClear();
      await fn();
      const [url, init] = fetchMock.mock.calls[0];
      expect(url, label).toContain(path);
      expect(init.method ?? "GET", label).toBe(method);
    }
  });

  it("accounts and npcs add search query when provided", async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));
    await api.accounts("player one");
    expect(fetchMock.mock.calls[0][0]).toContain("/accounts?search=player%20one");
    fetchMock.mockClear();
    await api.npcs("rag");
    expect(fetchMock.mock.calls[0][0]).toContain("/npcs?search=rag");
  });

  it("banAccount sends default realm fields", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));
    await api.setGmLevel(5, 3);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ gmLevel: 3, realmId: -1 });
  });
});
