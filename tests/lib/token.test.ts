import { afterEach, describe, expect, it, vi } from "vitest";
import { clearToken, getToken, setToken } from "@/lib/token";

describe("lib/token", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("stores, reads and clears the token", () => {
    expect(getToken()).toBeNull();
    setToken("abc");
    expect(getToken()).toBe("abc");
    clearToken();
    expect(getToken()).toBeNull();
  });

  it("is a no-op during SSR (no window)", () => {
    vi.stubGlobal("window", undefined);
    expect(getToken()).toBeNull();
    expect(() => setToken("x")).not.toThrow();
    expect(() => clearToken()).not.toThrow();
  });
});
