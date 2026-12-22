import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

const loadDirectory = vi.fn();
const loadPublicReferrer = vi.fn();
vi.mock("./directory-api", () => ({
  loadDirectory: (query: string, signal?: AbortSignal) => loadDirectory(query, signal),
  loadPublicReferrer: (username: string) => loadPublicReferrer(username),
}));

const { useDirectory, usePublicReferrer } = await import("./use-directory");

function Results({ query }: { query: string }) {
  const state = useDirectory(query);
  return <><p>{state.status}</p><p>{state.data?.total ?? "none"}</p><button onClick={state.retry}>Retry</button></>;
}

function Profile() {
  const state = usePublicReferrer("later-page-user");
  return <p>{state.status === "ready" ? state.data?.name ?? "Not found" : state.status}</p>;
}

const page = (total: number) => ({ items: [], total });

afterEach(() => { cleanup(); loadDirectory.mockReset(); loadPublicReferrer.mockReset(); });

it("passes the full query and ignores stale responses", async () => {
  let resolveOld!: (value: unknown) => void;
  loadDirectory.mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; })).mockResolvedValue(page(2));
  const view = render(<Results query="q=old&page=3" />);
  await waitFor(() => expect(resolveOld).toBeTypeOf("function"));
  view.rerender(<Results query="q=new&page=1&company=Acme&skill=Python" />);
  await screen.findByText("2");
  await act(async () => resolveOld(page(99)));
  expect(screen.queryByText("99")).toBeNull();
  expect(loadDirectory.mock.calls[1][0]).toBe("q=new&page=1&company=Acme&skill=Python");
  expect((loadDirectory.mock.calls[0][1] as AbortSignal).aborted).toBe(true);
});

it("clears the old page while a different query loads", async () => {
  loadDirectory.mockResolvedValueOnce(page(10)).mockImplementation(() => new Promise(() => {}));
  const view = render(<Results query="page=1" />);
  await screen.findByText("10");
  view.rerender(<Results query="page=2" />);
  expect(screen.queryByText("10")).toBeNull();
  expect(screen.getByText("loading")).toBeTruthy();
});

it("supports retry without silently showing empty results", async () => {
  loadDirectory.mockRejectedValueOnce(new Error("We couldn't load the directory.")).mockResolvedValueOnce(page(7));
  render(<Results query="q=Acme" />);
  await screen.findByText("error");
  await userEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByText("7");
});

it("loads profiles by username", async () => {
  loadPublicReferrer.mockResolvedValue({ name: "Later page user" });
  render(<Profile />);
  await screen.findByText("Later page user");
  expect(loadPublicReferrer).toHaveBeenCalledWith("later-page-user");
});

it("shows unlisted profiles as not found", async () => {
  loadPublicReferrer.mockResolvedValue(null);
  render(<Profile />);
  await screen.findByText("Not found");
});
