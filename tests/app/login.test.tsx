import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "@/app/login/page";
import { api, setToken } from "@/lib/api";
import { navMock } from "../helpers";
import type { ServerRules } from "@/lib/types";

vi.mock("@/lib/api", () => ({
  api: { rules: vi.fn(), login: vi.fn() },
  setToken: vi.fn(),
}));

const rules: ServerRules = {
  title: "Regras do Servidor",
  intro: "Bem-vindo",
  version: "2.0",
  rules: [{ title: "Respeito", text: "Seja legal" }],
  requireAcceptance: true,
  updatedAt: "2026-01-01",
};

const rulesMock = api.rules as ReturnType<typeof vi.fn>;
const loginMock = api.login as ReturnType<typeof vi.fn>;
const setTokenMock = setToken as ReturnType<typeof vi.fn>;

describe("LoginPage", () => {
  beforeEach(() => {
    rulesMock.mockResolvedValue(rules);
    loginMock.mockResolvedValue({ token: "jwt", username: "admin" });
  });

  it("renders rules and blocks login until accepted", async () => {
    render(<LoginPage />);
    expect(await screen.findByText(/Regras do Servidor \(v2.0\)/)).toBeInTheDocument();
    expect(screen.getByText("Bem-vindo")).toBeInTheDocument();
    expect(screen.getByText(/Seja legal/)).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText("Senha do painel"), "pw");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByText("Você precisa aceitar as regras do servidor.")).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it("logs in after accepting and stores acceptance", async () => {
    render(<LoginPage />);
    await screen.findByText(/Regras do Servidor/);
    await userEvent.click(screen.getByRole("checkbox"));
    const userInput = screen.getByDisplayValue("admin");
    await userEvent.clear(userInput);
    await userEvent.type(userInput, "root");
    await userEvent.type(screen.getByPlaceholderText("Senha do painel"), "pw");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => expect(loginMock).toHaveBeenCalledWith("root", "pw"));
    expect(setTokenMock).toHaveBeenCalledWith("jwt");
    expect(navMock.router.push).toHaveBeenCalledWith("/");
    expect(window.localStorage.getItem("wowsm_rules_accepted")).toBe("2.0");
  });

  it("skips acceptance when rules do not require it", async () => {
    rulesMock.mockResolvedValue({ ...rules, requireAcceptance: false });
    render(<LoginPage />);
    await screen.findByText(/Regras do Servidor/);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText("Senha do painel"), "pw");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(loginMock).toHaveBeenCalled());
  });

  it("pre-checks acceptance when stored version matches", async () => {
    window.localStorage.setItem("wowsm_rules_accepted", "2.0");
    render(<LoginPage />);
    const checkbox = await screen.findByRole("checkbox");
    expect(checkbox).toBeChecked();
  });

  it("shows error when login fails with Error", async () => {
    loginMock.mockRejectedValue(new Error("Credenciais inválidas"));
    render(<LoginPage />);
    await screen.findByText(/Regras do Servidor/);
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.type(screen.getByPlaceholderText("Senha do painel"), "pw");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByText("Credenciais inválidas")).toBeInTheDocument();
  });

  it("shows generic error when rejection is not an Error", async () => {
    loginMock.mockRejectedValue("nope");
    render(<LoginPage />);
    await screen.findByText(/Regras do Servidor/);
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.type(screen.getByPlaceholderText("Senha do painel"), "pw");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByText("Falha no login")).toBeInTheDocument();
  });

  it("still allows login when rules fail to load", async () => {
    rulesMock.mockRejectedValue(new Error("offline"));
    render(<LoginPage />);
    await waitFor(() => expect(rulesMock).toHaveBeenCalled());
    await userEvent.type(screen.getByPlaceholderText("Senha do painel"), "pw");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(loginMock).toHaveBeenCalled());
  });
});
