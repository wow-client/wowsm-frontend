import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ServicesPage from "@/app/services/page";
import { api } from "@/lib/api";
import { setLoggedIn } from "../helpers";

vi.mock("@/lib/api", () => ({ api: { services: vi.fn() } }));

const servicesMock = api.services as ReturnType<typeof vi.fn>;

describe("Services page", () => {
  it("renders services", async () => {
    setLoggedIn();
    servicesMock.mockResolvedValue([
      { name: "ac-worldserver", state: "running", status: "Up", image: "acore/worldserver" },
      { name: "ac-authserver", state: "exited", status: "Exited", image: null },
    ]);
    render(<ServicesPage />);
    expect(await screen.findByText("ac-worldserver")).toBeInTheDocument();
    expect(screen.getByText("running")).toBeInTheDocument();
    expect(screen.getByText("exited")).toBeInTheDocument();
    expect(screen.getByText("acore/worldserver")).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("shows error", async () => {
    setLoggedIn();
    servicesMock.mockRejectedValue(new Error("docker down"));
    render(<ServicesPage />);
    expect(await screen.findByText("docker down")).toBeInTheDocument();
  });
});
