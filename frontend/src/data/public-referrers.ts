export type RoleFamily = "Engineering" | "Product" | "Data" | "Management";
export type WhoCanRequest = "members" | "seekers";

export interface PublicReferrer {
  username: string;
  name: string;
  /** Short title shown on directory rows. */
  title: string;
  /** Longer title shown on the profile page. */
  fullTitle: string;
  company: string;
  /** One-line bio shown on request pages. */
  bio: string;
  /** Average response time, for example "< 2 hrs". */
  response: string;
  /** Upper bound of the response time in hours. Used for sorting and the speed filter. */
  responseHours: number | null;
  about: string;
  tags: string[];
  roleFamily: RoleFamily | "";
  /** True once the referrer confirmed a work email. Unverified referrers are never listed. */
  verified: boolean;
  /** The verified work email domain, for example "google.com". */
  verifiedDomain: string;
  /** Only referrers with this set are ever rendered in the directory. */
  openToReferring: boolean;
  /** Shows the "Active Referrer" badge: referred someone recently. */
  activeReferrer: boolean;
  whoCanRequest: WhoCanRequest;
  linkedin: string;
  /** Generated showcase profile: fictional person and company, never verified, takes no requests. */
  sample: boolean;
}

