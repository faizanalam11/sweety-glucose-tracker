import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DeleteReadingModal from "./DeleteReadingModal.jsx";

describe("DeleteReadingModal", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders reading details and calls onConfirm", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <DeleteReadingModal
        reading={{ id: 7, slot: "after_lunch", value: 155 }}
        busy={false}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByText("Delete the After lunch reading (155 mg/dl)?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("disables Delete button and blocks close while busy", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <DeleteReadingModal
        reading={{ id: 7, slot: "after_lunch", value: 155 }}
        busy={true}
        onClose={onClose}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.getByRole("button", { name: "Deleting…" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).not.toHaveBeenCalled();
  });
});
