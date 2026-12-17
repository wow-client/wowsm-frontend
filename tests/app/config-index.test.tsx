import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ConfigIndexPage from "@/app/config/page";
import { navMock, setLoggedIn } from "../helpers";

describe("Config index redirect", () => {
  it("redirects to world config", () => {
    setLoggedIn();
    render(<ConfigIndexPage />);
    expect(navMock.router.replace).toHaveBeenCalledWith("/config/world");
  });
});
