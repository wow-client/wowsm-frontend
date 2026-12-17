import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RulesPage from "@/app/rules/page";
import { api, ApiError } from "@/lib/api";
import { setLoggedIn } from "../helpers";
import type { ServerRules } from "@/lib/types";

vi.mock("@/lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/api")>();
  return { ...original, api: { rules: vi.fn(), saveRules: vi.fn() } };
});

const rules: ServerRules = {
  title: "Regras do Servidor",
  intro: "Bem-vindo",
  version: "1.0",
  rules: [{ title: "Respeito", text: "Seja legal" }],
  requireAcceptance: true,
  updatedAt: "",
};

const rulesMock = api.rules as ReturnType<typeof vi.fn>;
const saveMock = api.saveRules as ReturnType<typeof vi.fn>;

function field(label: string | RegExp): HTMLInputElement {
  return screen.getByText(label).parentElement!.querySelector("input") as HTMLInputElement;
}

describe("Rules page", () => {
  beforeEach(() => {
    setLoggedIn();
    rulesMock.mockResolvedValue(rules);
    saveMock.mockResolvedValue({ ...rules, version: "1.1" });
  });

  it("renders rules form", async () => {
    render(<RulesPage />);
    expect(await screen.findByDisplayValue("Regras do Servidor")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Bem-vindo")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Respeito")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Seja legal")).toBeInTheDocument();
    expect(screen.getByText("Itens (1)")).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("edits fields and saves", async () => {
    render(<RulesPage />);
    await screen.findByDisplayValue("Regras do Servidor");

    const title = screen.getByDisplayValue("Regras do Servidor");
    await userEvent.clear(title);
    await userEvent.type(title, "Novas Regras");
    const intro = screen.getByDisplayValue("Bem-vindo");
    await userEvent.clear(intro);
    await userEvent.type(intro, "Nova intro");
    const ruleTitle = screen.getByDisplayValue("Respeito");
    await userEvent.clear(ruleTitle);
    await userEvent.type(ruleTitle, "Educação");
    const ruleText = screen.getByDisplayValue("Seja legal");
    await userEvent.clear(ruleText);
    await userEvent.type(ruleText, "Trate bem");
    await userEvent.click(screen.getByRole("checkbox"));

    await userEvent.click(screen.getByText("Salvar regras"));
    await waitFor(() =>
      expect(saveMock).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Novas Regras",
          intro: "Nova intro",
          requireAcceptance: false,
          rules: [{ title: "Educação", text: "Trate bem" }],
        }),
      ),
    );
    expect(await screen.findByText("Regras salvas na versão 1.1.")).toBeInTheDocument();
  });

  it("adds and removes rules", async () => {
    render(<RulesPage />);
    await screen.findByDisplayValue("Regras do Servidor");
    await userEvent.click(screen.getByText("+ Adicionar regra"));
    expect(screen.getByText("Itens (2)")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Nova regra")).toBeInTheDocument();
    await userEvent.click(screen.getAllByText("Remover")[1]);
    expect(screen.getByText("Itens (1)")).toBeInTheDocument();
  });

  it("shows ApiError on save failure", async () => {
    saveMock.mockRejectedValue(new ApiError(400, "validation"));
    render(<RulesPage />);
    await screen.findByDisplayValue("Regras do Servidor");
    await userEvent.click(screen.getByText("Salvar regras"));
    expect(await screen.findByText("validation")).toBeInTheDocument();
  });

  it("shows fallback error on save failure", async () => {
    saveMock.mockRejectedValue(new Error("x"));
    render(<RulesPage />);
    await screen.findByDisplayValue("Regras do Servidor");
    await userEvent.click(screen.getByText("Salvar regras"));
    expect(await screen.findByText("Falha ao salvar regras")).toBeInTheDocument();
  });

  it("shows loading while rules load", () => {
    rulesMock.mockReturnValue(new Promise(() => {}));
    render(<RulesPage />);
    expect(screen.getByText("Carregando regras...")).toBeInTheDocument();
  });
});
