import { createClient } from "@aws-amplifygen3/backend-client-js";

declare global {
  interface ImportMetaEnv {
    readonly AMPLIFY_BACKEND_URL: string;
    readonly AMPLIFY_BACKEND_PUBLISHABLE_KEY: string;
  }
}

export type BackendClient = ReturnType<typeof createClient>;

let client: BackendClient | undefined;

/**
 * The one Amplify backend client for the page: sign-in and data. Both inlined values are public;
 * row level security in migrations/ protects the data.
 */
export function backend(): BackendClient {
  if (!client) {
    const url = import.meta.env.AMPLIFY_BACKEND_URL;
    const key = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
    if (!url || !key) {
      throw new Error("The Amplify backend is not configured. Start the app with `aws amplifygen3 local run`.");
    }
    client = createClient(url, key);
  }
  return client;
}
