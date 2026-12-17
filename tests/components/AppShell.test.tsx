import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import AppShell from "@/components/AppShell";
import { navMock } from "../helpers";

describe("AppShell", () => {
  it("renders navigation and highlights active item", () => {
    navMock.pathname = "/accounts";
    render(<AppShell><div>content</div></AppShell>);
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Config: World")).toBeInTheDocument();
    expect(screen.getByText("Config: Auth")).toBeInTheDocument();
    expect(screen.getByText("Contas")).toBeInTheDocument();
    expect(screen.getByText("NPCs")).toBeInTheDocument();
    expect(screen.getByText("Regras / Termos")).toBeInTheDocument();
    expect(screen.getByText("Serviços")).toBeInTheDocument();
    expect(screen.getByText("content")).toBeInTheDocument();
    const accountsLink = screen.getByText("Contas").closest("a");
    expect(accountsLink?.className).toMatch(/navActive/);
    const dashLink = screen.getByText("Dashboard").closest("a");
    expect(dashLink?.className).not.toMatch(/navActive/);
  });

  it("logout clears token and redirects to login", async () => {
    window.localStorage.setItem("wowsm_token", "abc");
    render(<AppShell><div /></AppShell>);
    await userEvent.click(screen.getByText("Sair"));
    expect(window.localStorage.getItem("wowsm_token")).toBeNull();
    expect(navMock.router.push).toHaveBeenCalledWith("/login");
  });
});
