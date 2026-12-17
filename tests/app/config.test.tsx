import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ConfigPage from "@/app/config/[type]/page";
import { api, ApiError } from "@/lib/api";
import { navMock, setLoggedIn } from "../helpers";
import type { ConfigDocument, ConfigPreset } from "@/lib/types";

vi.mock("@/lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...original,
    api: {
      config: vi.fn(),
      presets: vi.fn(),
      saveConfig: vi.fn(),
      applyPreset: vi.fn(),
      rawConfig: vi.fn(),
      saveRawConfig: vi.fn(),
    },
  };
});

const doc: ConfigDocument = {
  type: "WORLD",
  path: "/acore/worldserver.conf",
  categories: [
    { id: "server", name: "Servidor & Rede", description: "Portas" },
    { id: "rates_xp", name: "Rates & XP", description: "XP" },
    { id: "empty", name: "Vazio", description: "" },
  ],
  entries: [
    { key: "RealmID", label: "Realm ID", description: "ID do realm", type: "INT", category: "server", value: "1", defaultValue: "1", min: 1, max: 255, options: [] },
    { key: "BindIP", label: "Bind IP", description: "IP", type: "STRING", category: "server", value: null, defaultValue: "0.0.0.0", min: null, max: null, options: [] },
    { key: "Network.TcpNodelay", label: "TCP Nodelay", description: "bool", type: "BOOL", category: "server", value: "1", defaultValue: "1", min: null, max: null, options: [] },
    { key: "Rate.XP.Kill", label: "XP Kill", description: "xp", type: "FLOAT", category: "rates_xp", value: "1", defaultValue: "1", min: 0, max: 100, options: [] },
  ],
};

const preset: ConfigPreset = { id: "blizzlike", name: "Blizzlike (1x)", description: "padrão", changes: [] };

const configMock = api.config as ReturnType<typeof vi.fn>;
const presetsMock = api.presets as ReturnType<typeof vi.fn>;
const saveMock = api.saveConfig as ReturnType<typeof vi.fn>;
const applyPresetMock = api.applyPreset as ReturnType<typeof vi.fn>;
const rawMock = api.rawConfig as ReturnType<typeof vi.fn>;
const saveRawMock = api.saveRawConfig as ReturnType<typeof vi.fn>;

describe("Config editor page", () => {
  beforeEach(() => {
    setLoggedIn();
    navMock.params = { type: "world" };
    configMock.mockResolvedValue(doc);
    presetsMock.mockResolvedValue([preset]);
    saveMock.mockResolvedValue(doc);
    applyPresetMock.mockResolvedValue(doc);
    rawMock.mockResolvedValue({ type: "WORLD", path: "/x.conf", content: "RealmID = 1\n" });
    saveRawMock.mockResolvedValue({ type: "WORLD", path: "/x.conf", content: "RealmID = 2\n" });
  });

  it("renders entries grouped by category and skips empty categories", async () => {
    render(<ConfigPage />);
    expect(await screen.findByText("Servidor & Rede")).toBeInTheDocument();
    expect(screen.getByText("Rates & XP")).toBeInTheDocument();
    expect(screen.queryByText("Vazio")).not.toBeInTheDocument();
    expect(screen.getByText("Realm ID")).toBeInTheDocument();
    expect(screen.getByText("RealmID")).toBeInTheDocument();
    expect(screen.getByText("/acore/worldserver.conf")).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveValue("1");
    expect(screen.getByDisplayValue("0.0.0.0")).toBeInTheDocument();
  });

  it("renders auth title for auth type", async () => {
    navMock.params = { type: "auth" };
    render(<ConfigPage />);
    expect(await screen.findByText("Configuração: Authserver")).toBeInTheDocument();
  });

  it("filters entries by search", async () => {
    render(<ConfigPage />);
    await screen.findByText("Realm ID");
    await userEvent.type(screen.getByPlaceholderText(/Buscar configuração/), "RealmID");
    expect(screen.getByText("Realm ID")).toBeInTheDocument();
    expect(screen.queryByText("XP Kill")).not.toBeInTheDocument();
  });

  it("saves changed values", async () => {
    render(<ConfigPage />);
    await screen.findByText("Realm ID");
    const saveButton = screen.getByRole("button", { name: /Salvar alterações/ });
    expect(saveButton).toBeDisabled();

    const realmInput = screen.getByText("Realm ID").parentElement!.parentElement!.querySelector("input") as HTMLInputElement;
    await userEvent.clear(realmInput);
    await userEvent.type(realmInput, "2");
    expect(screen.getByRole("button", { name: /Salvar alterações \(1\)/ })).toBeEnabled();

    await userEvent.click(screen.getByRole("button", { name: /Salvar alterações/ }));
    await waitFor(() => expect(saveMock).toHaveBeenCalledWith("world", [{ key: "RealmID", value: "2" }]));
    expect(await screen.findByText("1 configuração(ões) salva(s) com sucesso.")).toBeInTheDocument();
  });

  it("shows api error message on save failure", async () => {
    saveMock.mockRejectedValue(new ApiError(400, "falhou"));
    render(<ConfigPage />);
    await screen.findByText("Realm ID");
    const realmInput = screen.getByText("Realm ID").parentElement!.parentElement!.querySelector("input") as HTMLInputElement;
    await userEvent.clear(realmInput);
    await userEvent.type(realmInput, "3");
    await userEvent.click(screen.getByRole("button", { name: /Salvar alterações/ }));
    expect(await screen.findByText("falhou")).toBeInTheDocument();
  });

  it("shows fallback message for non ApiError save failure", async () => {
    saveMock.mockRejectedValue(new Error("x"));
    render(<ConfigPage />);
    await screen.findByText("Realm ID");
    const realmInput = screen.getByText("Realm ID").parentElement!.parentElement!.querySelector("input") as HTMLInputElement;
    await userEvent.clear(realmInput);
    await userEvent.type(realmInput, "3");
    await userEvent.click(screen.getByRole("button", { name: /Salvar alterações/ }));
    expect(await screen.findByText("Falha ao salvar")).toBeInTheDocument();
  });

  it("applies preset after confirmation", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<ConfigPage />);
    await screen.findByText("Blizzlike (1x)");
    await userEvent.click(screen.getByText("Blizzlike (1x)"));
    await waitFor(() => expect(applyPresetMock).toHaveBeenCalledWith("world", "blizzlike"));
    expect(await screen.findByText('Preset "Blizzlike (1x)" aplicado.')).toBeInTheDocument();
    confirmSpy.mockRestore();
  });

  it("does not apply preset when cancelled", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<ConfigPage />);
    await screen.findByText("Blizzlike (1x)");
    await userEvent.click(screen.getByText("Blizzlike (1x)"));
    expect(applyPresetMock).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });

  it("shows error when preset fails", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    applyPresetMock.mockRejectedValue(new Error("x"));
    render(<ConfigPage />);
    await screen.findByText("Blizzlike (1x)");
    await userEvent.click(screen.getByText("Blizzlike (1x)"));
    expect(await screen.findByText("Falha ao aplicar preset")).toBeInTheDocument();
  });

  it("edits and saves the raw config", async () => {
    render(<ConfigPage />);
    await screen.findByText("Realm ID");
    await userEvent.click(screen.getByText("Arquivo bruto (.conf)"));
    const textarea = await screen.findByRole("textbox");
    expect(textarea).toHaveValue("RealmID = 1\n");
    await userEvent.clear(textarea);
    await userEvent.type(textarea, "RealmID = 2");
    await userEvent.click(screen.getByRole("button", { name: /Salvar arquivo/ }));
    await waitFor(() => expect(saveRawMock).toHaveBeenCalledWith("world", "RealmID = 2"));
    expect(await screen.findByText("Arquivo salvo com backup (.bak).")).toBeInTheDocument();
  });

  it("reloads raw content", async () => {
    render(<ConfigPage />);
    await screen.findByText("Realm ID");
    await userEvent.click(screen.getByText("Arquivo bruto (.conf)"));
    await screen.findByRole("textbox");
    rawMock.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Recarregar" }));
    await waitFor(() => expect(rawMock).toHaveBeenCalledTimes(1));
  });

  it("shows error when raw load fails", async () => {
    rawMock.mockRejectedValue(new Error("no file"));
    render(<ConfigPage />);
    await screen.findByText("Realm ID");
    await userEvent.click(screen.getByText("Arquivo bruto (.conf)"));
    expect(await screen.findByText("Falha ao ler arquivo")).toBeInTheDocument();
  });

  it("shows error when raw save fails", async () => {
    saveRawMock.mockRejectedValue(new Error("x"));
    render(<ConfigPage />);
    await screen.findByText("Realm ID");
    await userEvent.click(screen.getByText("Arquivo bruto (.conf)"));
    await screen.findByRole("textbox");
    await userEvent.click(screen.getByRole("button", { name: /Salvar arquivo/ }));
    expect(await screen.findByText("Falha ao salvar arquivo")).toBeInTheDocument();
  });

  it("toggles bool select and returns to the form tab", async () => {
    render(<ConfigPage />);
    await screen.findByText("Realm ID");
    const boolSelect = screen.getByRole("combobox");
    await userEvent.selectOptions(boolSelect, "0");
    expect(screen.getByRole("button", { name: /Salvar alterações \(1\)/ })).toBeEnabled();

    await userEvent.click(screen.getByText("Arquivo bruto (.conf)"));
    await screen.findByRole("textbox");
    await userEvent.click(screen.getByText("Editor por categoria"));
    expect(screen.getByText("Realm ID")).toBeInTheDocument();
  });

  it("reloads the document", async () => {
    render(<ConfigPage />);
    await screen.findByText("Realm ID");
    configMock.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Recarregar" }));
    await waitFor(() => expect(configMock).toHaveBeenCalledTimes(1));
  });

  it("shows load error", async () => {
    configMock.mockRejectedValue(new Error("x"));
    render(<ConfigPage />);
    expect(await screen.findByText("Falha ao carregar configuração")).toBeInTheDocument();
  });
});

