import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AdminHomePage from "../page";

describe("AdminHomePage", () => {
  it("shows the admin console card", () => {
    render(<AdminHomePage />);
    expect(screen.getByText("Konsol Admin")).toBeInTheDocument();
  });
});
