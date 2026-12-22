import { backend } from "./backend";
import { ApiError } from "./workspace-api";

const UNREACHABLE = "Could not reach the server. Check your connection and try again.";

/** The response is identical for registered and unregistered addresses by design. */
export async function requestPasswordReset(email: string): Promise<void> {
  let result;
  try {
    result = await backend().auth.requestPasswordReset({ email, redirectTo: `${window.location.origin}/reset-password` });
  } catch {
    throw new ApiError(UNREACHABLE, 0);
  }
  if (result.error) {
    if (result.error.status === 429) throw new ApiError("Too many attempts. Try again later.", 429);
    if (result.error.status === 0) throw new ApiError(UNREACHABLE, 0);
    throw new ApiError("Could not send the reset link. Please try again.", result.error.status ?? 500);
  }
}

/** A 400 means the link cannot be used any more: expired, already used or invalid. */
export async function confirmPasswordReset(token: string, password: string): Promise<void> {
  let result;
  try {
    result = await backend().auth.resetPassword({ token, newPassword: password });
  } catch {
    throw new ApiError(UNREACHABLE, 0);
  }
  if (result.error) {
    const status = result.error.status ?? 500;
    if (status === 0) throw new ApiError(UNREACHABLE, 0);
    if (status === 429) throw new ApiError("Too many attempts. Try again later.", 429);
    throw new ApiError(status === 400 ? "This reset link can't be used." : "Could not update your password. Please try again.", status);
  }
}
