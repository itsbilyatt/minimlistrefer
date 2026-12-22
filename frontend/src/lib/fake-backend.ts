import { vi } from "vitest";

/** Test double for the Amplify backend client: only the calls the auth code makes. */
type Result = { data: unknown; error: null } | { data: null; error: { code?: string; message?: string; status?: number } };

export interface FakeProfile {
  id: string;
  username: string;
  full_name: string;
  role: "seeker" | "employee";
  company: string | null;
  email_domain: string;
  verified: boolean;
}

export function fakeBackend() {
  const state = {
    session: null as null | { user: { id: string; email: string; name: string } },
    profile: null as FakeProfile | null,
    insert: vi.fn(async (row: Record<string, unknown>): Promise<Result> => {
      state.profile = {
        id: state.session?.user.id ?? "", full_name: state.session?.user.name ?? "",
        email_domain: state.session?.user.email.split("@")[1] ?? "", verified: row.role === "employee",
        username: String(row.username), role: row.role as FakeProfile["role"], company: (row.company as string | null) ?? null,
      };
      return { data: state.profile, error: null };
    }),
  };
  const auth = {
    getSession: vi.fn(async () => ({ data: { session: state.session }, error: null as null | { status: number } })),
    signIn: {
      email: vi.fn<(credentials: { email: string; password: string }) => Promise<{ data: object; error: Result["error"] }>>(
        async () => ({ data: {}, error: null })),
    },
    signUp: {
      email: vi.fn<(credentials: Record<string, string>) => Promise<{ data: { user: null; session: null }; error: Result["error"] }>>(
        async () => ({ data: { user: null, session: null }, error: null })),
    },
    signOut: vi.fn(async () => ({ error: null as Result["error"] })),
  };
  const from = vi.fn(() => ({
    select: () => ({
      // Like the real backend: signed-in users can also read listed referrers, so only a read
      // filtered by the user's id returns a single row.
      eq: (column: string, value: string) => ({
        maybeSingle: async () => ({
          data: column === "id" && state.profile?.id === value ? state.profile : null, error: null,
        }),
      }),
      maybeSingle: async () => ({ data: null, error: { code: "PGRST116", message: "multiple rows" } }),
    }),
    insert: (row: Record<string, unknown>) => ({ select: () => ({ single: () => state.insert(row) }) }),
  }));
  return { client: { auth, from }, auth, from, state };
}

export type FakeBackend = ReturnType<typeof fakeBackend>;
