import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import Home from "./page";

test("muestra el nombre del sistema", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { name: "Agua Panalvia" })).toBeDefined();
});
