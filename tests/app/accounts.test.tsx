import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AccountsPage from "@/app/accounts/page";
import { api, ApiError } from "@/lib/api";
import { setLoggedIn } from "../helpers";
import type { Account } from "@/lib/types";

vi.mock("@/lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...original,
    api: {
      accounts: vi.fn(),
      createAccount: vi.fn(),
      changePassword: vi.fn(),
      setGmLevel: vi.fn(),
      banAccount: vi.fn(),
      unbanAccount: vi.fn(),
    },
  };
});

const account: Account = {
  id: 1, username: "ADMIN", email: "a@b.c", joindate: "2026-01-01", lastIp: "127.0.0.1",
  locked: false, expansion: 2, gmLevel: 3, banned: false, banReason: null,
};
const player: Account = {
  id: 2, username: "PLAYER", email: null, joindate: null, lastIp: null,
  locked: true, expansion: 2, gmLevel: 0, banned: true, banReason: "CHEAT",
};

const accountsMock = api.accounts as ReturnType<typeof vi.fn>;
const createMock = api.createAccount as ReturnType<typeof vi.fn>;
const passwordMock = api.changePassword as ReturnType<typeof vi.fn>;
const gmMock = api.setGmLevel as ReturnType<typeof vi.fn>;
const banMock = api.banAccount as ReturnType<typeof vi.fn>;
const unbanMock = api.unbanAccount as ReturnType<typeof vi.fn>;

function modalByTitle(title: string | RegExp): HTMLElement {
  return screen.getByText(title, { selector: "h2" }).parentElement!;
}

function field(label: string | RegExp, scope: HTMLElement = document.body): HTMLInputElement {
  return within(scope).getByText(label).parentElement!.querySelector("input") as HTMLInputElement;
}

describe("Accounts page", () => {
  beforeEach(() => {
    setLoggedIn();
    accountsMock.mockResolvedValue([account, player]);
    createMock.mockResolvedValue(account);
    passwordMock.mockResolvedValue(account);
    gmMock.mockResolvedValue(account);
    banMock.mockResolvedValue(player);
    unbanMock.mockResolvedValue({ ...player, banned: false });
  });

  it("renders accounts with badges and fallbacks", async () => {
    render(<AccountsPage />);
    expect(await screen.findByText("ADMIN")).toBeInTheDocument();
    expect(screen.getByText("GM 3")).toBeInTheDocument();
    expect(screen.getByText("Player")).toBeInTheDocument();
    expect(screen.getByText("Banido")).toBeInTheDocument();
    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);
    expect(screen.getByText("a@b.c")).toBeInTheDocument();
    expect(screen.getByText("127.0.0.1")).toBeInTheDocument();
  });

  it("shows empty state", async () => {
    accountsMock.mockResolvedValue([]);
    render(<AccountsPage />);
    expect(await screen.findByText("Nenhuma conta encontrada.")).toBeInTheDocument();
  });

  it("shows load error", async () => {
    accountsMock.mockRejectedValue(new Error("db down"));
    render(<AccountsPage />);
    expect(await screen.findByText("db down")).toBeInTheDocument();
  });

  it("searches accounts", async () => {
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.type(screen.getByPlaceholderText(/Buscar por usuário/), "adm{enter}");
    await waitFor(() => expect(accountsMock).toHaveBeenLastCalledWith("adm"));
  });

  it("creates an account", async () => {
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.click(screen.getByText("+ Nova conta"));
    await userEvent.type(field("Usuário", modalByTitle("Nova conta")), "newbie");
    await userEvent.type(field("Senha", modalByTitle("Nova conta")), "pass123");
    await userEvent.type(field("E-mail", modalByTitle("Nova conta")), "n@b.c");
    const gmInput = field("GM level (0 = player)", modalByTitle("Nova conta"));
    await userEvent.clear(gmInput);
    await userEvent.type(gmInput, "2");
    await userEvent.click(screen.getByText("Confirmar"));

    await waitFor(() =>
      expect(createMock).toHaveBeenCalledWith({
        username: "newbie",
        password: "pass123",
        email: "n@b.c",
        gmLevel: 2,
        expansion: 2,
      }),
    );
    expect(await screen.findByText("Conta criada com sucesso.")).toBeInTheDocument();
  });

  it("creates account without email and gm level", async () => {
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.click(screen.getByText("+ Nova conta"));
    await userEvent.type(field("Usuário", modalByTitle("Nova conta")), "plain");
    await userEvent.type(field("Senha", modalByTitle("Nova conta")), "pass123");
    await userEvent.click(screen.getByText("Confirmar"));
    await waitFor(() =>
      expect(createMock).toHaveBeenCalledWith(expect.objectContaining({ email: null, gmLevel: 0 })),
    );
  });

  it("shows ApiError from create in the modal", async () => {
    createMock.mockRejectedValue(new ApiError(409, "Username already exists"));
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.click(screen.getByText("+ Nova conta"));
    await userEvent.type(field("Usuário", modalByTitle("Nova conta")), "dupe");
    await userEvent.type(field("Senha", modalByTitle("Nova conta")), "pass123");
    await userEvent.click(screen.getByText("Confirmar"));
    expect((await screen.findAllByText("Username already exists")).length).toBeGreaterThan(0);
  });

  it("shows fallback error when create fails with plain error", async () => {
    createMock.mockRejectedValue(new Error("x"));
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.click(screen.getByText("+ Nova conta"));
    await userEvent.type(field("Usuário", modalByTitle("Nova conta")), "dupe");
    await userEvent.type(field("Senha", modalByTitle("Nova conta")), "pass123");
    await userEvent.click(screen.getByText("Confirmar"));
    expect((await screen.findAllByText("Falha na operação")).length).toBeGreaterThan(0);
  });

  it("changes a password", async () => {
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.click(screen.getAllByRole("button", { name: "Senha" })[0]);
    expect(screen.getByText("Alterar senha — ADMIN")).toBeInTheDocument();
    await userEvent.type(field("Nova senha", modalByTitle(/Alterar senha/)), "newpass");
    await userEvent.click(screen.getByText("Confirmar"));
    await waitFor(() => expect(passwordMock).toHaveBeenCalledWith(1, "newpass"));
    expect(await screen.findByText("Senha alterada com sucesso.")).toBeInTheDocument();
  });

  it("sets gm level with prefilled value", async () => {
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.click(screen.getAllByRole("button", { name: "GM" })[0]);
    expect(screen.getByText("GM level — ADMIN")).toBeInTheDocument();
    const input = field("GM level (0-6)", modalByTitle(/GM level/));
    expect(input).toHaveValue(3);
    await userEvent.clear(input);
    await userEvent.type(input, "1");
    await userEvent.click(screen.getByText("Confirmar"));
    await waitFor(() => expect(gmMock).toHaveBeenCalledWith(1, 1));
    expect(await screen.findByText("GM level atualizado.")).toBeInTheDocument();
  });

  it("bans an account", async () => {
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.click(screen.getAllByRole("button", { name: "Banir" })[0]);
    expect(screen.getByText("Banir conta — ADMIN")).toBeInTheDocument();
    await userEvent.type(field("Motivo", modalByTitle(/Banir conta/)), "abuse");
    await userEvent.type(field(/Duração/, modalByTitle(/Banir conta/)), "24");
    await userEvent.click(screen.getByText("Confirmar"));
    await waitFor(() => expect(banMock).toHaveBeenCalledWith(1, "abuse", 24));
    expect(await screen.findByText("Conta banida.")).toBeInTheDocument();
  });

  it("bans with defaults when fields are empty", async () => {
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.click(screen.getAllByRole("button", { name: "Banir" })[0]);
    await userEvent.click(screen.getByText("Confirmar"));
    await waitFor(() => expect(banMock).toHaveBeenCalledWith(1, "Banido via WOWSM", 0));
  });

  it("unbans an account", async () => {
    render(<AccountsPage />);
    await screen.findByText("PLAYER");
    await userEvent.click(screen.getByRole("button", { name: "Desbanir" }));
    await waitFor(() => expect(unbanMock).toHaveBeenCalledWith(2));
    expect(await screen.findByText("Conta desbanida.")).toBeInTheDocument();
  });

  it("shows error when unban fails", async () => {
    unbanMock.mockRejectedValue(new Error("x"));
    render(<AccountsPage />);
    await screen.findByText("PLAYER");
    await userEvent.click(screen.getByRole("button", { name: "Desbanir" }));
    expect(await screen.findByText("Falha ao desbanir")).toBeInTheDocument();
  });

  it("cancels the modal", async () => {
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.click(screen.getByText("+ Nova conta"));
    await userEvent.click(screen.getByText("Cancelar"));
    expect(screen.queryByText("Nova conta", { selector: "h2" })).not.toBeInTheDocument();
  });

  it("closes the modal when clicking the backdrop", async () => {
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.click(screen.getByText("+ Nova conta"));
    const title = screen.getByText("Nova conta", { selector: "h2" });
    await userEvent.click(title.parentElement!.parentElement!);
    expect(screen.queryByText("Nova conta", { selector: "h2" })).not.toBeInTheDocument();
  });

  it("keeps modal open when clicking inside it", async () => {
    render(<AccountsPage />);
    await screen.findByText("ADMIN");
    await userEvent.click(screen.getByText("+ Nova conta"));
    const modal = screen.getByText("Nova conta", { selector: "h2" }).parentElement!;
    await userEvent.click(modal);
    expect(screen.getByText("Nova conta", { selector: "h2" })).toBeInTheDocument();
    within(modal).getByText("Cancelar");
  });
});
