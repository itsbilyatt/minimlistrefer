import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { useSettingsForm } from "./use-settings-form";

function Form({ save }: { save: (values: { name: string }) => Promise<void> }) {
  const form = useSettingsForm({ name: "Alice" }, undefined, save);
  return <form onSubmit={form.submit}>
    <label>Name<input value={form.values.name} onChange={(event) => form.set("name", event.target.value)} /></label>
    <button type="submit">Save</button>
    {form.justSaved && <p>Saved</p>}
    {form.formError && <p role="alert">{form.formError}</p>}
    <p>{form.dirty ? "Unsaved" : "Unchanged"}</p>
  </form>;
}
afterEach(cleanup);

it("reports saved only after the server confirms", async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  render(<Form save={save} />);
  await userEvent.type(screen.getByLabelText("Name"), " Updated");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("Saved");
  expect(save).toHaveBeenCalledWith({ name: "Alice Updated" });
});
it("retains unsaved changes and exposes server errors", async () => {
  const save = vi.fn().mockRejectedValue(new Error("Username already taken"));
  render(<Form save={save} />);
  await userEvent.type(screen.getByLabelText("Name"), " Updated");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByRole("alert");
  expect(screen.queryByText("Saved")).toBeNull();
  expect(screen.getByText("Unsaved")).toBeTruthy();
});
