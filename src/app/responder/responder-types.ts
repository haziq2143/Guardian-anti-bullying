import type { VerificationStatus } from "@/lib/constants";

export interface ResponderProfile {
  id: string;
  verificationStatus: VerificationStatus;
  isAvailable: boolean;
  baseLat: number;
  baseLng: number;
  radiusKm: number;
  skillsNote: string;
  rejectionReason: string | null;
  appliedAt?: string;
  ethicsAcceptedAt?: string | null;
  safetyProtocolAcceptedAt?: string | null;
}

export interface ResponderAlert {
  dispatchId: string;
  dispatchStatus: string;
  approxDistanceMeters: number;
  notifiedAt: string;
  requesterName: string;
  sos: {
    id: string;
    alertType: "SOS_NOW" | "HELP_ALERT";
    status: string;
    gpsFallbackMode: string;
    locationLabel: string;
    latitude: number | null;
    longitude: number | null;
    locationAccuracy: number | null;
    locationSharingActive: boolean;
    approxDistanceText: string | null;
    myDispatchStatus: string | null;
    acceptedByResponderName: string | null;
    communityHelpersCount?: number;
    duressActive?: boolean;
    lastLocationAt?: string | null;
    signalStale?: boolean;
    locationTrail?: { lat: number; lng: number; accuracy: number | null; ts: string }[];
    expiresAt: string;
  };
}

export type ResponderDecision = "ACCEPTED" | "DECLINED" | "UNABLE";
export type ResponderTransition = "ASSISTANCE_IN_PROGRESS" | "RESOLVED";
