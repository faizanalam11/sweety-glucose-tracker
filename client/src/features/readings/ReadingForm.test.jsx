import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ReadingForm from "./ReadingForm.jsx";

vi.mock("../../api.js", () => ({
  api: vi.fn(),
}));

import { api } from "../../api.js";

const TODAY = "2026-12-31";

describe("ReadingForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows required error when submitted empty and clears it on typing", async () => {
    const user = userEvent.setup();
    render(
      <ReadingForm
        date={TODAY}
        usedSlots={new Set()}
        editing={null}
        onSaved={vi.fn()}
        onError={vi.fn()}
      />
    );

    await user.click(screen.getByRole("button", { name: "Add reading" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Please enter a glucose value.");

    await user.type(screen.getByLabelText(/Glucose value/i), "112");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("rejects values outside 40 to 600 or decimals", async () => {
    const user = userEvent.setup();
    render(
      <ReadingForm
        date={TODAY}
        usedSlots={new Set()}
        editing={null}
        onSaved={vi.fn()}
        onError={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/Glucose value/i);
    await user.type(input, "35");
    await user.click(screen.getByRole("button", { name: "Add reading" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Value must be between 40 and 600 mg/dl.");

    await user.clear(input);
    await user.type(input, "120.5");
    await user.click(screen.getByRole("button", { name: "Add reading" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Value must be between 40 and 600 mg/dl.");
  });

  it("defaults to the first unused slot and submits POST for a new reading", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn().mockResolvedValue(undefined);
    api.mockResolvedValueOnce({ reading: { id: 1, date: TODAY, slot: "after_breakfast", value: 145 } });

    render(
      <ReadingForm
        date={TODAY}
        usedSlots={new Set(["morning_fasting"])}
        editing={null}
        onSaved={onSaved}
        onError={vi.fn()}
      />
    );

    expect(screen.getByRole("button", { name: /After breakfast/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Glucose value/i), "145");
    await user.click(screen.getByRole("button", { name: "Add reading" }));

    expect(api).toHaveBeenCalledWith("/api/readings", {
      method: "POST",
      body: { date: TODAY, slot: "after_breakfast", value: 145 },
    });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it("submits PUT when editing an existing reading", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn().mockResolvedValue(undefined);
    api.mockResolvedValueOnce({ reading: { id: 42, date: TODAY, slot: "after_lunch", value: 132 } });

    render(
      <ReadingForm
        date={TODAY}
        usedSlots={new Set(["after_lunch"])}
        editing={{ id: 42, date: TODAY, slot: "after_lunch", value: 150 }}
        onSaved={onSaved}
        onError={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/Glucose value/i);
    expect(input).toHaveValue("150");

    await user.clear(input);
    await user.type(input, "132");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(api).toHaveBeenCalledWith("/api/readings/42", {
      method: "PUT",
      body: { date: TODAY, slot: "after_lunch", value: 132 },
    });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it("blocks duplicate slot submission in add mode", async () => {
    const user = userEvent.setup();
    render(
      <ReadingForm
        date={TODAY}
        usedSlots={new Set(["after_lunch"])}
        editing={null}
        onSaved={vi.fn()}
        onError={vi.fn()}
      />
    );

    await user.click(screen.getByRole("button", { name: /Morning \(fasting\)/i }));
    await user.click(screen.getByRole("option", { name: "After lunch" }));
    await user.type(screen.getByLabelText(/Glucose value/i), "130");
    await user.click(screen.getByRole("button", { name: "Add reading" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "You already have an After lunch reading for this date."
    );
    expect(api).not.toHaveBeenCalled();
  });
});
