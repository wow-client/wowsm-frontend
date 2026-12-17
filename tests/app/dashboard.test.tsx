import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DashboardPage from "@/app/page";
import { api } from "@/lib/api";
import { setLoggedIn } from "../helpers";
import type { DashboardSummary } from "@/lib/types";

vi.mock("@/lib/api", () => ({
  api: { dashboard: vi.fn() },
}));

const dashboardMock = api.dashboard as ReturnType<typeof vi.fn>;

const summary: DashboardSummary = {
  serverName: "AzerothCore WotLK",
  worldPath: "/acore/worldserver.conf",
  authPath: "/acore/authserver.conf",
  keyRates: {
    RealmID: "1",
    WorldServerPort: "8085",
    MaxPlayerLevel: "80",
    "Rate.XP.Kill": "2",
    "Rate.Drop.Money": "1.5",
    "Rate.Reputation.Gain": null,
  },
  services: [
    { name: "ac-worldserver", state: "running", status: "Up 2 hours" },
    { name: "ac-authserver", state: "exited", status: "Exited (0)" },
  ],
};

describe("DashboardPage", () => {
  it("shows loading state first", () => {
    setLoggedIn();
    dashboardMock.mockReturnValue(new Promise(() => {}));
    render(<DashboardPage />);
    expect(screen.getByText("Carregando resumo...")).toBeInTheDocument();
  });

  it("renders summary, rates and services", async () => {
    setLoggedIn();
    dashboardMock.mockResolvedValue(summary);
    render(<DashboardPage />);

    expect(await screen.findByText(/AzerothCore WotLK/)).toBeInTheDocument();
    expect(screen.getByText("8085")).toBeInTheDocument();
    expect(screen.getByText("80")).toBeInTheDocument();
    expect(screen.getByText("Rate.XP.Kill")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("1.5")).toBeInTheDocument();
    expect(screen.getByText("running")).toBeInTheDocument();
    expect(screen.getByText("exited")).toBeInTheDocument();
    expect(screen.getByText("Up 2 hours")).toBeInTheDocument();
    expect(screen.getByText("World: /acore/worldserver.conf")).toBeInTheDocument();
    expect(screen.getByText("Auth: /acore/authserver.conf")).toBeInTheDocument();
  });

  it("renders dashes when key values are missing", async () => {
    setLoggedIn();
    dashboardMock.mockResolvedValue({
      ...summary,
      keyRates: { "Rate.XP.Kill": null },
    });
    render(<DashboardPage />);
    expect(await screen.findAllByText("-")).not.toHaveLength(0);
  });

  it("shows error message", async () => {
    setLoggedIn();
    dashboardMock.mockRejectedValue(new Error("sem conexão"));
    render(<DashboardPage />);
    expect(await screen.findByText("sem conexão")).toBeInTheDocument();
  });
});
