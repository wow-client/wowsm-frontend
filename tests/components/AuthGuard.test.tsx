import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AuthGuard from "@/components/AuthGuard";
import { navMock, setLoggedIn } from "../helpers";

describe("AuthGuard", () => {
  it("redirects to login when no token", () => {
    render(<AuthGuard><div>secret</div></AuthGuard>);
    expect(navMock.router.replace).toHaveBeenCalledWith("/login");
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
    expect(screen.getByText("Carregando...")).toBeInTheDocument();
  });

  it("uses the server snapshot during SSR", () => {
    const html = renderToString(<AuthGuard><div>secret</div></AuthGuard>);
    expect(html).toContain("Carregando");
  });

  it("renders children when token exists", async () => {
    setLoggedIn();
    render(<AuthGuard><div>secret</div></AuthGuard>);
    expect(await screen.findByText("secret")).toBeInTheDocument();
    expect(navMock.router.replace).not.toHaveBeenCalled();
  });
});
