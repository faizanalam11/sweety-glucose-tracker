import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ReadingsPanel from "./ReadingsPanel.jsx";

describe("ReadingsPanel", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders empty state with enabled Add reading button", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();

    render(
      <ReadingsPanel
        date="2026-10-15"
        readings={[]}
        onAdd={onAdd}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(
      screen.getByText("No readings yet for this day. Click Add reading to log your first one.")
    ).toBeInTheDocument();

    const addBtn = screen.getByRole("button", { name: "Add reading" });
    expect(addBtn).toBeEnabled();
    await user.click(addBtn);
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it("disables Add reading at 4/4 readings while keeping Edit and Delete enabled", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const readings = [
      { id: 1, slot: "morning_fasting", value: 100 },
      { id: 2, slot: "after_breakfast", value: 130 },
      { id: 3, slot: "after_lunch", value: 145 },
      { id: 4, slot: "after_dinner", value: 120 },
    ];

    render(
      <ReadingsPanel
        date="2026-10-15"
        readings={readings}
        onAdd={vi.fn()}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    const addBtn = screen.getByRole("button", { name: "Add reading" });
    expect(addBtn).toBeDisabled();
    expect(addBtn).toHaveAttribute("title", "All 4 readings added for this day.");

    const editBtns = screen.getAllByRole("button", { name: "Edit" });
    const deleteBtns = screen.getAllByRole("button", { name: "Delete" });
    expect(editBtns).toHaveLength(4);
    expect(deleteBtns).toHaveLength(4);

    await user.click(editBtns[0]);
    expect(onEdit).toHaveBeenCalledWith(readings[0]);

    await user.click(deleteBtns[1]);
    expect(onDelete).toHaveBeenCalledWith(readings[1]);
  });
});
