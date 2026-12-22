import type { PublicReferrer } from "@/data/public-referrers";

/** Listing and verification are server-owned, never inferred from the viewer's role. */
export function listedFor(referrers: PublicReferrer[]) {
  return referrers.filter((referrer) => referrer.openToReferring && (referrer.verified || referrer.sample));
}
