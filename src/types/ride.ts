import type { Place } from "@/types/geo";

export type UserRole = "driver" | "passenger";

export type VehicleType = "bike" | "car";

export type RideRequestStatus =
  "open" | "accepted_by_driver" | "confirmed" | "rejected" | "cancelled";

export type DriverRequestResponseStatus =
  | "interested"
  | "not_interested"
  | "awaiting_confirmation"
  | "declined"
  | "accepted"
  | "cancelled";

export type DriverRequestResponse = {
  status: DriverRequestResponseStatus;
  fullName: string;
  updatedAt: number;
};

export type VehicleInfo = {
  makeModel: string;
  color: string;
  plate: string;
};

export type UserProfile = {
  uid: string;
  role: UserRole;
  fullName: string;
  phone: string;
  email: string;
  /** Driver only */
  licenseNumber?: string;
  vehicleType?: VehicleType;
  vehicle?: VehicleInfo;
  onboardingComplete: boolean;
  /** Optional public profile meta */
  rating?: number;
  trips?: number;
  bio?: string;
  memberSince?: string;
  etaMinutes?: number;
  fare?: number;
  currency?: string;
  distanceKm?: number;
};

export type RideRequest = {
  id: string;
  passengerId: string;
  passengerName: string;
  pickup: Place;
  dropoff: Place;
  fare: number;
  currency: string;
  status: RideRequestStatus;
  driverId?: string;
  driverName?: string;
  /** UID-keyed responses stored on the existing request record. */
  driverResponses?: Record<string, DriverRequestResponse>;
  /** Only this rider may accept or decline the passenger's final confirmation request. */
  selectedDriverId?: string;
  createdAt: number;
};

export type ChatMessage = {
  id: string;
  requestId: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  createdAt: number;
};

export type OnboardingDraft = {
  role?: UserRole;
  fullName?: string;
  phone?: string;
  licenseNumber?: string;
  vehicleType?: VehicleType;
  vehicle?: Partial<VehicleInfo>;
};

/**
 * Driver card shown to passengers on Home. Optional fields are only present
 * when stored on the profile; the web app never invents ratings or ETAs.
 */
export type NearbyRider = {
  id: string;
  fullName: string;
  rating?: number;
  trips: number;
  vehicleType: VehicleType;
  vehicle: VehicleInfo;
  etaMinutes?: number;
  fare?: number;
  currency?: string;
  distanceKm?: number;
};

/** Public profile another user can open (rider or passenger). */
export type PublicUserProfile = {
  id: string;
  role: UserRole;
  fullName: string;
  rating?: number;
  trips: number;
  phone?: string;
  bio?: string;
  memberSince?: string;
  vehicleType?: VehicleType;
  vehicle?: VehicleInfo;
  etaMinutes?: number;
  fare?: number;
  currency?: string;
  distanceKm?: number;
};

/** Days a package or Find-a-ride search runs. */
export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

/** Going · Coming · Round Trip */
export type TripType = "going" | "coming" | "round_trip";

/** Weekly · 15-day · Monthly package length */
export type PackageLength = "weekly" | "days_15" | "monthly";

export type PackageStatus = "draft" | "live" | "paused" | "ended";

/** Clock time as HH:mm (24h), e.g. "08:30". */
export type ClockTime = string;

/** Rider-posted recurring ride offer. */
export type RidePackage = {
  id: string;
  riderId: string;
  riderName: string;
  vehicleType: VehicleType;
  from: Place;
  to: Place;
  tripType: TripType;
  /** Starting time for Going / Round Trip outbound (HH:mm). */
  goingTime?: ClockTime;
  /** Returning time for Coming / Round Trip return (HH:mm). */
  comingTime?: ClockTime;
  weekdays: Weekday[];
  packageLength: PackageLength;
  /** Listed price always as weekly rate for easy compare. */
  pricePerWeek: number;
  currency: string;
  seats: number;
  seatsLeft: number;
  status: PackageStatus;
  startsAt: number;
  endsAt: number;
  createdAt: number;
  updatedAt: number;
};

/** Passenger search criteria — Find a ride. */
export type FindARide = {
  passengerId: string;
  from: Place;
  to: Place;
  /** Preferred leave time HH:mm */
  leaveAround: ClockTime;
  weekdays: Weekday[];
  updatedAt: number;
};

/** Passenger asks to join a package — same trust steps as ride requests. */
export type SeatRequest = {
  id: string;
  packageId: string;
  passengerId: string;
  passengerName: string;
  riderId: string;
  riderName: string;
  fromLabel: string;
  toLabel: string;
  pricePerWeek: number;
  currency: string;
  status: RideRequestStatus;
  createdAt: number;
};

export type PackageMatchTier = "great" | "good" | "wider";

export type PackageMatch = {
  pkg: RidePackage;
  sharedDays: number;
  timeDeltaMinutes: number;
  distanceKm: number;
  riderRating: number;
  /** Soft rank 0–100 (higher is better). */
  score: number;
  /** How strong the fit is for the passenger. */
  tier: PackageMatchTier;
  /** Endpoint near From/To, or along the rider’s corridor. */
  matchKind: "endpoint" | "corridor";
  /** Scannable chips under the match card (place · time · days). */
  factors: string[];
  /** Full reason for a11y / fallback — includes tier label */
  reason: string;
};
