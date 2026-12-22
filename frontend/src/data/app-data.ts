import type { PublicReferrer } from "./public-referrers";

/** API view models for the authenticated user. */

export type RequestStatus = "pending" | "accepted" | "referred" | "declined";

export const STATUS_LABEL: Record<RequestStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  referred: "Referred",
  declined: "Declined",
};

export interface TimelineEvent {
  label: string;
  date: string;
}

/** A referral request the current user sent as a candidate. */
export interface SentRequest {
  id: string;
  /** Referrer attached to this owned request. */
  referrerUsername: string;
  referrer: PublicReferrer;
  role: string;
  jobUrl: string;
  message: string;
  /** File name of the attached resume, or null when none was attached. */
  resume: string | null;
  resumeSize: number | null;
  sentAt: string;
  status: RequestStatus;
  timeline: TimelineEvent[];
}

/** A referral request the current user received as an employee. */
export interface IncomingReferral {
  id: string;
  candidateName: string;
  candidateHeadline: string;
  /** Only shared with the employee after they accept. */
  candidateEmail: string;
  role: string;
  jobUrl: string;
  message: string;
  resume: string | null;
  resumeSize: number | null;
  skills: string[];
  receivedAt: string;
  status: RequestStatus;
}

export interface AppNotification {
  id: string;
  text: string;
  time: string;
  read: boolean;
  to: string;
  /** "employee" notifications only reach accounts that can receive referral requests. */
  audience: "all" | "employee";
}

