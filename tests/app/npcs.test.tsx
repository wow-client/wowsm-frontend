import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NpcsPage from "@/app/npcs/page";
import { api, ApiError } from "@/lib/api";
import { setLoggedIn } from "../helpers";
import type { Npc } from "@/lib/types";

vi.mock("@/lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/api")>();
  return { ...original, api: { npcs: vi.fn(), updateNpc: vi.fn() } };
});

const ragnaros: Npc = {
  entry: 11502, name: "Ragnaros", subname: "Fire Lord", minLevel: 63, maxLevel: 63,
  faction: 1081, rank: 3, healthModifier: 330, damageModifier: 13,
  experienceModifier: 1, npcFlag: 0, aiName: "SmartAI", scriptName: "boss_ragnaros",
};
const hogger: Npc = {
  entry: 448, name: "Hogger", subname: null, minLevel: 11, maxLevel: 11,
  faction: 25, rank: 1, healthModifier: 2, damageModifier: 2,
  experienceModifier: 1.5, npcFlag: 128, aiName: "", scriptName: "",
};

const npcsMock = api.npcs as ReturnType<typeof vi.fn>;
const updateMock = api.updateNpc as ReturnType<typeof vi.fn>;

function field(label: string): HTMLInputElement {
  return screen.getByText(label).parentElement!.querySelector("input") as HTMLInputElement;
}

describe("NPCs page", () => {
  beforeEach(() => {
    setLoggedIn();
    npcsMock.mockResolvedValue([ragnaros, hogger]);
    updateMock.mockResolvedValue(ragnaros);
  });

  it("renders npcs with subname when present", async () => {
    render(<NpcsPage />);
    expect(await screen.findByText("Ragnaros")).toBeInTheDocument();
    expect(screen.getByText("<Fire Lord>")).toBeInTheDocument();
    expect(screen.getByText("11502")).toBeInTheDocument();
    expect(screen.getByText("63-63")).toBeInTheDocument();
  });

  it("shows empty state", async () => {
    npcsMock.mockResolvedValue([]);
    render(<NpcsPage />);
    expect(await screen.findByText("Nenhum NPC encontrado.")).toBeInTheDocument();
  });

  it("searches npcs", async () => {
    render(<NpcsPage />);
    await screen.findByText("Ragnaros");
    await userEvent.type(screen.getByPlaceholderText(/Buscar por entry/), "rag{enter}");
    await waitFor(() => expect(npcsMock).toHaveBeenLastCalledWith("rag"));
  });

  it("edits and saves an npc", async () => {
    render(<NpcsPage />);
    await screen.findByText("Ragnaros");
    await userEvent.click(screen.getAllByText("Editar")[0]);
    expect(screen.getByText("Editar NPC 11502 — Ragnaros")).toBeInTheDocument();

    const hp = field("Multiplicador de HP");
    expect(hp.value).toBe("330");
    await userEvent.clear(hp);
    await userEvent.type(hp, "400");
    const script = field("ScriptName");
    await userEvent.clear(script);
    await userEvent.type(script, "boss_new");

    await userEvent.click(screen.getByText("Salvar"));
    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith(
        11502,
        expect.objectContaining({ healthModifier: 400, scriptName: "boss_new", aiName: "SmartAI" }),
      ),
    );
    expect(await screen.findByText("NPC 11502 atualizado.")).toBeInTheDocument();
    expect(screen.queryByText("Editar NPC 11502 — Ragnaros")).not.toBeInTheDocument();
  });

  it("shows ApiError when save fails", async () => {
    updateMock.mockRejectedValue(new ApiError(400, "invalid field"));
    render(<NpcsPage />);
    await screen.findByText("Ragnaros");
    await userEvent.click(screen.getAllByText("Editar")[0]);
    await userEvent.click(screen.getByText("Salvar"));
    expect((await screen.findAllByText("invalid field")).length).toBeGreaterThan(0);
  });

  it("shows fallback error when save fails with plain error", async () => {
    updateMock.mockRejectedValue(new Error("x"));
    render(<NpcsPage />);
    await screen.findByText("Ragnaros");
    await userEvent.click(screen.getAllByText("Editar")[0]);
    await userEvent.click(screen.getByText("Salvar"));
    expect((await screen.findAllByText("Falha ao salvar NPC")).length).toBeGreaterThan(0);
  });

  it("cancels the modal", async () => {
    render(<NpcsPage />);
    await screen.findByText("Ragnaros");
    await userEvent.click(screen.getAllByText("Editar")[0]);
    await userEvent.click(screen.getByText("Cancelar"));
    expect(screen.queryByText("Editar NPC 11502 — Ragnaros")).not.toBeInTheDocument();
  });

  it("closes the modal when clicking the backdrop", async () => {
    render(<NpcsPage />);
    await screen.findByText("Ragnaros");
    await userEvent.click(screen.getAllByText("Editar")[0]);
    const title = screen.getByText("Editar NPC 11502 — Ragnaros");
    await userEvent.click(title.parentElement!.parentElement!);
    expect(screen.queryByText("Editar NPC 11502 — Ragnaros")).not.toBeInTheDocument();
  });

  it("shows load error", async () => {
    npcsMock.mockRejectedValue(new Error("world db down"));
    render(<NpcsPage />);
    expect(await screen.findByText("world db down")).toBeInTheDocument();
  });
});
