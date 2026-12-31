import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AuthScreen from "./AuthScreen.jsx";

vi.mock("../../api.js", () => ({
  api: vi.fn(),
  setToken: vi.fn(),
}));

import { api, setToken } from "../../api.js";

describe("AuthScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows API error on failed login and clears it when switching to Sign up", async () => {
    const user = userEvent.setup();
    api.mockRejectedValueOnce(new Error("Email or password is incorrect."));

    render(<AuthScreen onAuth={vi.fn()} />);

    await user.type(screen.getByLabelText("Email"), "demo@sweety.local");
    await user.type(screen.getByLabelText("Password"), "wrongpass");
    const loginButtons = screen.getAllByRole("button", { name: "Log in" });
    await user.click(loginButtons[loginButtons.length - 1]);

    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");

    await user.click(screen.getByRole("button", { name: "Sign up" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
  });

  it("registers a new user and persists token", async () => {
    const user = userEvent.setup();
    const onAuth = vi.fn();
    api.mockResolvedValueOnce({
      token: "jwt-123",
      user: { id: 1, name: "Jane", email: "jane@example.com" },
    });

    render(<AuthScreen onAuth={onAuth} />);

    await user.click(screen.getByRole("button", { name: "Sign up" }));
    await user.type(screen.getByLabelText("Name"), "Jane");
    await user.type(screen.getByLabelText("Email"), "jane@example.com");
    await user.type(screen.getByLabelText("Password"), "Secret123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(api).toHaveBeenCalledWith("/api/auth/register", {
      method: "POST",
      body: { name: "Jane", email: "jane@example.com", password: "Secret123" },
    });
    await waitFor(() => {
      expect(setToken).toHaveBeenCalledWith("jwt-123");
      expect(onAuth).toHaveBeenCalledWith({ id: 1, name: "Jane", email: "jane@example.com" });
    });
  });
});
