import type { PublicReferrer } from "@/data/public-referrers";
import type { AuthState } from "./auth-context";

export type BlockReason = "own" | "sample" | "unverified" | "restricted";

export const BLOCK_MESSAGE: Record<BlockReason, string> = {
  own: "This is your profile. You can't send yourself a request.",
  sample: "This is a sample profile for the showcase. The person and company are fictional, so it takes no requests.",
  unverified: "This referrer hasn't verified a work email yet, so requests are paused.",
  restricted: "This referrer only accepts requests from job seekers.",
};

/** Why the signed-in viewer can't send a request to this referrer, or undefined when they can. */
export function requestBlockReason(
  referrer: PublicReferrer,
  viewer: Pick<AuthState, "user" | "signedIn" | "role" | "verified">,
): BlockReason | undefined {
  if (!viewer.signedIn) return undefined;
  if (referrer.username === viewer.user?.username) return "own";
  if (referrer.sample) return "sample";
  if (!referrer.verified) return "unverified";
  if (referrer.whoCanRequest === "seekers" && viewer.role !== "seeker") return "restricted";
  return undefined;
}
