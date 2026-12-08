"use client";

/* eslint-disable react-hooks/set-state-in-effect -- these effects bind/unbind Firebase auth and RTDB subscriptions. */
import { DEFAULT_CURRENCY } from "@/constants/ride";
import { sendChatMessage, subscribeAllMessages } from "@/lib/firebase/messages";
import {
  clearFindARide,
  subscribeFindARide,
  upsertFindARide,
} from "@/lib/firebase/needs";
import {
  createRidePackage,
  isPackageJoinable,
  setPackageStatus,
  subscribePackages,
  updateRidePackage,
} from "@/lib/firebase/packages";
import {
  acceptRideRequest,
  cancelRideRequest,
  confirmRideRequest,
  createRideRequest,
  rejectRideRequest,
  respondToRideRequest,
  selectRideRequestDriver,
  subscribeRequests,
} from "@/lib/firebase/requests";
import {
  acceptSeatRequest,
  cancelOpenAsksForPackage,
  cancelSeatRequest,
  confirmSeatRequest,
  createSeatRequest,
  rejectSeatRequest,
  subscribeSeatRequests,
} from "@/lib/firebase/seatRequests";
import {
  clearOnboardingDraft,
  findPublicProfile,
  findPublicProfileByName,
  getOnboardingDraft,
  getUserProfile,
  profileToNearbyRider,
  setOnboardingDraft,
  setUserProfile,
  subscribeAllUsers,
  subscribeUserProfile,
} from "@/lib/firebase/users";
import { matchPackages } from "@/lib/matching/scorePackage";
import { useAuth } from "@/providers/AuthProvider";
import type { Place } from "@/types/geo";
import type {
  ChatMessage,
  ClockTime,
  FindARide,
  NearbyRider,
  OnboardingDraft,
  PackageLength,
  PackageMatch,
  PublicUserProfile,
  RidePackage,
  RideRequest,
  SeatRequest,
  TripType,
  UserProfile,
  UserRole,
  VehicleInfo,
  VehicleType,
  Weekday,
} from "@/types/ride";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type PackageWriteInput = {
  from: Place;
  to: Place;
  tripType: TripType;
  goingTime?: ClockTime;
  comingTime?: ClockTime;
  weekdays: Weekday[];
  packageLength: PackageLength;
  pricePerWeek: number;
  seats: number;
  currency?: string;
  startsAt?: number;
};

type SessionContextValue = {
  isSessionReady: boolean;
  profile: UserProfile | null;
  draft: OnboardingDraft;
  requests: RideRequest[];
  messages: ChatMessage[];
  nearbyDrivers: NearbyRider[];
  users: UserProfile[];
  packages: RidePackage[];
  packagesReady: boolean;
  myPackages: RidePackage[];
  findARide: FindARide | null;
  matchedPackages: PackageMatch[];
  seatRequests: SeatRequest[];
  openSeatRequests: SeatRequest[];
  /** Open + waiting-for-confirm asks for the rider inbox. */
  pendingSeatRequests: SeatRequest[];
  /** Prefer confirmed, else accepted, else open — for banners. */
  myActiveSeatRequest: SeatRequest | null;
  /** Confirmed join for chat badge / threads. */
  myConfirmedSeatRequest: SeatRequest | null;
  /** Passenger pending ask (open or accepted). */
  myPendingSeatAsk: SeatRequest | null;
  isOnboardingComplete: boolean;
  role: UserRole | null;
  updateDraft: (patch: OnboardingDraft) => void;
  completeOnboarding: (
    profile: Omit<UserProfile, "onboardingComplete">,
  ) => Promise<void>;
  createRequest: (input: {
    pickup: Place;
    dropoff: Place;
    fare: number;
    currency?: string;
  }) => Promise<RideRequest | null>;
  respondToRequest: (requestId: string, interested: boolean) => Promise<void>;
  selectRequestDriver: (requestId: string, driverUid: string) => Promise<void>;
  acceptRequest: (requestId: string) => Promise<void>;
  rejectRequest: (requestId: string) => Promise<void>;
  confirmRequest: (requestId: string) => Promise<void>;
  cancelRequest: (requestId: string) => Promise<void>;
  sendMessage: (requestId: string, text: string) => Promise<void>;
  messagesFor: (requestId: string) => ChatMessage[];
  getPublicProfile: (id: string) => PublicUserProfile | null;
  getPublicProfileByName: (
    name: string,
    role?: UserRole,
  ) => PublicUserProfile | null;
  myActiveRequest: RideRequest | null;
  openRequests: RideRequest[];
  resetLocalSession: () => void;
  createPackage: (input: PackageWriteInput) => Promise<RidePackage | null>;
  updatePackage: (
    packageId: string,
    input: PackageWriteInput,
  ) => Promise<RidePackage | null>;
  pausePackage: (packageId: string) => Promise<void>;
  resumePackage: (packageId: string) => Promise<void>;
  endPackage: (packageId: string) => Promise<void>;
  saveFindARide: (input: {
    from: Place;
    to: Place;
    leaveAround: ClockTime;
    weekdays: Weekday[];
  }) => Promise<FindARide | null>;
  clearNeed: () => Promise<void>;
  askToJoin: (packageId: string) => Promise<SeatRequest | null>;
  acceptSeatAsk: (requestId: string) => Promise<void>;
  rejectSeatAsk: (requestId: string) => Promise<void>;
  confirmSeatAsk: (requestId: string) => Promise<void>;
  cancelSeatAsk: (requestId: string) => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const { user, isReady: isAuthReady } = useAuth();
  const [isSessionReady, setIsSessionReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [draft, setDraft] = useState<OnboardingDraft>({});
  const [requests, setRequests] = useState<RideRequest[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [packages, setPackages] = useState<RidePackage[]>([]);
  const [packagesReady, setPackagesReady] = useState(false);
  const [findARide, setFindARide] = useState<FindARide | null>(null);
  const [seatRequests, setSeatRequests] = useState<SeatRequest[]>([]);

  useEffect(() => {
    if (!isAuthReady) return;

    let cancelled = false;
    let unsubscribeProfile: (() => void) | undefined;

    const hydrate = async () => {
      if (!user) {
        unsubscribeProfile?.();
        setProfile(null);
        setDraft({});
        setFindARide(null);
        setIsSessionReady(true);
        return;
      }

      setIsSessionReady(false);

      try {
        const remote = await getUserProfile(user.uid);

        if (cancelled) return;

        if (remote?.onboardingComplete) {
          setProfile(remote);
          setDraft({});
        } else {
          const remoteDraft = await getOnboardingDraft(user.uid);
          if (cancelled) return;
          setProfile(null);
          setDraft((prev) => {
            const merged: OnboardingDraft = {
              ...prev,
              ...remoteDraft,
              role: remoteDraft.role ?? prev.role,
              fullName:
                remoteDraft.fullName ||
                prev.fullName ||
                user.displayName ||
                undefined,
              phone: remoteDraft.phone ?? prev.phone,
              licenseNumber: remoteDraft.licenseNumber ?? prev.licenseNumber,
              vehicleType: remoteDraft.vehicleType ?? prev.vehicleType,
              vehicle: remoteDraft.vehicle ?? prev.vehicle,
            };
            void setOnboardingDraft(user.uid, merged);
            return merged;
          });
        }

        unsubscribeProfile = subscribeUserProfile(user.uid, (next) => {
          if (cancelled || !next) return;
          setProfile(next);
        });
      } catch {
        if (cancelled) return;
        setProfile(null);
        setDraft({ fullName: user.displayName || undefined });
      } finally {
        if (!cancelled) setIsSessionReady(true);
      }
    };

    void hydrate();

    return () => {
      cancelled = true;
      unsubscribeProfile?.();
    };
  }, [isAuthReady, user]);

  useEffect(() => {
    if (!user) {
      setRequests([]);
      setMessages([]);
      setUsers([]);
      setPackages([]);
      setPackagesReady(false);
      setSeatRequests([]);
      setFindARide(null);
      return;
    }

    const unsubRequests = subscribeRequests(setRequests);
    const unsubMessages = subscribeAllMessages(setMessages);
    const unsubUsers = subscribeAllUsers(setUsers);
    const unsubPackages = subscribePackages((next) => {
      setPackages(next);
      setPackagesReady(true);
    });
    const unsubSeats = subscribeSeatRequests(setSeatRequests);

    return () => {
      unsubRequests();
      unsubMessages();
      unsubUsers();
      unsubPackages();
      unsubSeats();
    };
  }, [user]);

  useEffect(() => {
    if (!user || profile?.role !== "passenger") {
      setFindARide(null);
      return;
    }
    return subscribeFindARide(user.uid, setFindARide);
  }, [user, profile?.role]);

  const updateDraft = useCallback(
    (patch: OnboardingDraft) => {
      setDraft((prev) => {
        const next = { ...prev, ...patch };
        const uid = user?.uid;
        if (uid) {
          void setOnboardingDraft(uid, next);
        }
        return next;
      });
    },
    [user],
  );

  const completeOnboarding = useCallback(
    async (next: Omit<UserProfile, "onboardingComplete">) => {
      const completed: UserProfile = { ...next, onboardingComplete: true };
      await setUserProfile(completed);
      if (user) {
        await clearOnboardingDraft(user.uid);
      }
      setProfile(completed);
      setDraft({});
    },
    [user],
  );

  const createRequest = useCallback(
    async (input: {
      pickup: Place;
      dropoff: Place;
      fare: number;
      currency?: string;
    }) => {
      if (!profile || profile.role !== "passenger") {
        throw new Error("Only passengers can request a rider.");
      }
      try {
        return await createRideRequest({
          passenger: profile,
          pickup: input.pickup,
          dropoff: input.dropoff,
          fare: input.fare,
          currency: input.currency ?? DEFAULT_CURRENCY,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (message.toLowerCase().includes("permission")) {
          throw new Error(
            "Firebase blocked this request. Publish database.rules.json in Realtime Database → Rules.",
          );
        }
        throw error instanceof Error
          ? error
          : new Error("Could not create ride request.");
      }
    },
    [profile],
  );

  const acceptRequest = useCallback(
    async (requestId: string) => {
      if (!profile || profile.role !== "driver") {
        throw new Error("Only drivers can accept a ride confirmation.");
      }
      const accepted = await acceptRideRequest(requestId, profile);
      if (!accepted) {
        throw new Error("This request is no longer assigned to you.");
      }
    },
    [profile],
  );

  const respondToRequest = useCallback(
    async (requestId: string, interested: boolean) => {
      if (!profile || profile.role !== "driver") {
        throw new Error("Only drivers can respond to a ride request.");
      }
      const saved = await respondToRideRequest(requestId, profile, interested);
      if (!saved) {
        throw new Error("This request is no longer open for responses.");
      }
    },
    [profile],
  );

  const selectRequestDriver = useCallback(
    async (requestId: string, driverUid: string) => {
      if (!profile || profile.role !== "passenger") {
        throw new Error("Only the passenger can select a rider.");
      }
      const selected = await selectRideRequestDriver(
        requestId,
        profile.uid,
        driverUid,
      );
      if (!selected) {
        throw new Error(
          "This rider is no longer available for this request. Please refresh and try another.",
        );
      }
    },
    [profile],
  );

  const rejectRequest = useCallback(
    async (requestId: string) => {
      if (!profile || profile.role !== "driver") {
        throw new Error("Only drivers can decline a ride confirmation.");
      }
      const declined = await rejectRideRequest(requestId, profile.uid);
      if (!declined) {
        throw new Error("This request is no longer waiting for your response.");
      }
    },
    [profile],
  );

  const confirmRequest = useCallback(
    async (requestId: string) => {
      if (!profile || profile.role !== "passenger") {
        throw new Error("Only passengers can confirm a ride.");
      }
      const confirmed = await confirmRideRequest(requestId, profile.uid);
      if (!confirmed) {
        throw new Error("Ride is not ready to confirm yet.");
      }
      await sendChatMessage({
        requestId,
        senderRole: "driver",
        senderName: confirmed.driverName ?? "Driver",
        text: "Hi! I accepted your ride. See you at pickup.",
      });
    },
    [profile],
  );

  const cancelRequest = useCallback(
    async (requestId: string) => {
      if (!profile) return;
      await cancelRideRequest(requestId, profile.uid);
    },
    [profile],
  );

  const sendMessage = useCallback(
    async (requestId: string, text: string) => {
      if (!profile) return;
      const trimmed = text.trim();
      if (!trimmed) return;
      await sendChatMessage({
        requestId,
        senderRole: profile.role,
        senderName: profile.fullName,
        text: trimmed,
      });
    },
    [profile],
  );

  const messagesFor = useCallback(
    (requestId: string) =>
      messages
        .filter((m) => m.requestId === requestId)
        .sort((a, b) => a.createdAt - b.createdAt),
    [messages],
  );

  const getPublicProfileFn = useCallback(
    (id: string) => findPublicProfile(users, id),
    [users],
  );

  const getPublicProfileByNameFn = useCallback(
    (name: string, role?: UserRole) =>
      findPublicProfileByName(users, name, role),
    [users],
  );

  const createPackage = useCallback(
    async (input: PackageWriteInput) => {
      if (!profile || profile.role !== "driver") {
        throw new Error("Only riders can post packages.");
      }
      return createRidePackage({
        rider: profile,
        ...input,
        startsAt: input.startsAt,
        status: "live",
      });
    },
    [profile],
  );

  const updatePackage = useCallback(
    async (packageId: string, input: PackageWriteInput) => {
      if (!profile || profile.role !== "driver") {
        throw new Error("Only riders can edit packages.");
      }
      return updateRidePackage(packageId, profile.uid, {
        ...input,
        startsAt: input.startsAt,
        seatsLeft: undefined,
      });
    },
    [profile],
  );

  const pausePackage = useCallback(
    async (packageId: string) => {
      if (!profile || profile.role !== "driver") return;
      await cancelOpenAsksForPackage(packageId, profile.uid);
      await setPackageStatus(packageId, profile.uid, "paused");
    },
    [profile],
  );

  const resumePackage = useCallback(
    async (packageId: string) => {
      if (!profile || profile.role !== "driver") return;
      await setPackageStatus(packageId, profile.uid, "live");
    },
    [profile],
  );

  const endPackage = useCallback(
    async (packageId: string) => {
      if (!profile || profile.role !== "driver") return;
      await cancelOpenAsksForPackage(packageId, profile.uid);
      await setPackageStatus(packageId, profile.uid, "ended");
    },
    [profile],
  );

  const saveFindARide = useCallback(
    async (input: {
      from: Place;
      to: Place;
      leaveAround: ClockTime;
      weekdays: Weekday[];
    }) => {
      if (!profile || profile.role !== "passenger") {
        throw new Error("Only passengers can save Find a ride.");
      }
      return upsertFindARide({
        passengerId: profile.uid,
        ...input,
      });
    },
    [profile],
  );

  const clearNeed = useCallback(async () => {
    if (!profile || profile.role !== "passenger") return;
    await clearFindARide(profile.uid);
    setFindARide(null);
  }, [profile]);

  const askToJoin = useCallback(
    async (packageId: string) => {
      if (!profile || profile.role !== "passenger") {
        throw new Error("Only passengers can ask to join.");
      }
      // One pending ask at a time; confirmed joins still block another ask.
      const busy = seatRequests.some(
        (s) =>
          s.passengerId === profile.uid &&
          ["open", "accepted_by_driver", "confirmed"].includes(s.status),
      );
      if (busy) {
        throw new Error(
          "Finish or cancel your current ask before joining another package.",
        );
      }
      const pkg = packages.find((p) => p.id === packageId);
      if (!pkg || !isPackageJoinable(pkg)) {
        throw new Error("This package is not available.");
      }
      return createSeatRequest({ passenger: profile, pkg });
    },
    [profile, packages, seatRequests],
  );

  const acceptSeatAsk = useCallback(
    async (requestId: string) => {
      if (!profile || profile.role !== "driver") {
        throw new Error("Only riders can accept.");
      }
      const ok = await acceptSeatRequest(requestId, profile.uid);
      if (!ok) {
        throw new Error("Could not accept — no seats left or ask changed.");
      }
    },
    [profile],
  );

  const rejectSeatAsk = useCallback(
    async (requestId: string) => {
      if (!profile || profile.role !== "driver") return;
      await rejectSeatRequest(requestId, profile.uid);
    },
    [profile],
  );

  const confirmSeatAsk = useCallback(
    async (requestId: string) => {
      if (!profile || profile.role !== "passenger") {
        throw new Error("Only passengers can confirm.");
      }
      const confirmed = await confirmSeatRequest(requestId, profile.uid);
      if (!confirmed) {
        throw new Error("Ask is not ready to confirm yet.");
      }
      await sendChatMessage({
        requestId,
        senderRole: "passenger",
        senderName: profile.fullName,
        text: "Confirmed — looking forward to our rides.",
      });
    },
    [profile],
  );

  const cancelSeatAsk = useCallback(
    async (requestId: string) => {
      if (!profile) return;
      await cancelSeatRequest(requestId, profile.uid);
    },
    [profile],
  );

  const nearbyDrivers = useMemo(() => {
    return (
      users
        .filter((u) => u.uid !== profile?.uid)
        .map(profileToNearbyRider)
        .filter((rider): rider is NearbyRider => rider != null)
        // No live location exists, so order by stored reputation instead of a fabricated ETA.
        .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.trips - a.trips)
    );
  }, [users, profile?.uid]);

  const myActiveRequest = useMemo(() => {
    if (!profile) return null;
    const activeStatuses = new Set(["open", "accepted_by_driver", "confirmed"]);
    return (
      requests.find((r) => {
        if (!activeStatuses.has(r.status)) return false;
        if (profile.role === "passenger") return r.passengerId === profile.uid;
        return r.driverId === profile.uid;
      }) ?? null
    );
  }, [profile, requests]);

  const openRequests = useMemo(
    () => requests.filter((r) => r.status === "open"),
    [requests],
  );

  const myPackages = useMemo(() => {
    if (!profile || profile.role !== "driver") return [];
    return packages.filter((p) => p.riderId === profile.uid);
  }, [packages, profile]);

  const matchedPackages = useMemo(() => {
    if (!findARide) return [];
    const ratingsByRiderId: Record<string, number> = {};
    for (const u of users) {
      if (u.rating != null) ratingsByRiderId[u.uid] = u.rating;
    }
    return matchPackages(findARide, packages, { ratingsByRiderId });
  }, [findARide, packages, users]);

  const openSeatRequests = useMemo(() => {
    if (!profile || profile.role !== "driver") return [];
    return seatRequests.filter(
      (s) => s.riderId === profile.uid && s.status === "open",
    );
  }, [seatRequests, profile]);

  const pendingSeatRequests = useMemo(() => {
    if (!profile || profile.role !== "driver") return [];
    return seatRequests.filter(
      (s) =>
        s.riderId === profile.uid &&
        (s.status === "open" || s.status === "accepted_by_driver"),
    );
  }, [seatRequests, profile]);

  const mineSeat = useCallback(
    (s: SeatRequest) => {
      if (!profile) return false;
      if (profile.role === "passenger") return s.passengerId === profile.uid;
      return s.riderId === profile.uid;
    },
    [profile],
  );

  const myConfirmedSeatRequest = useMemo(() => {
    if (!profile) return null;
    return (
      seatRequests.find((s) => s.status === "confirmed" && mineSeat(s)) ?? null
    );
  }, [seatRequests, profile, mineSeat]);

  const myPendingSeatAsk = useMemo(() => {
    if (!profile || profile.role !== "passenger") return null;
    return (
      seatRequests.find(
        (s) =>
          s.passengerId === profile.uid &&
          (s.status === "open" || s.status === "accepted_by_driver"),
      ) ?? null
    );
  }, [seatRequests, profile]);

  /** Prefer confirmed → accepted → open so chat/banners stay correct. */
  const myActiveSeatRequest = useMemo(() => {
    if (!profile) return null;
    const mine = seatRequests.filter(mineSeat);
    return (
      mine.find((s) => s.status === "confirmed") ??
      mine.find((s) => s.status === "accepted_by_driver") ??
      mine.find((s) => s.status === "open") ??
      null
    );
  }, [seatRequests, profile, mineSeat]);

  /** Flip expired live packages to ended for the owning rider (+ cascade asks). */
  useEffect(() => {
    if (!profile || profile.role !== "driver") return;
    const now = Date.now();
    const expired = myPackages.filter(
      (p) => p.status === "live" && p.endsAt < now,
    );
    if (expired.length === 0) return;
    void Promise.all(
      expired.map(async (p) => {
        await cancelOpenAsksForPackage(p.id, profile.uid);
        await setPackageStatus(p.id, profile.uid, "ended");
      }),
    );
  }, [profile, myPackages]);

  const resetLocalSession = useCallback(() => {
    setProfile(null);
    setDraft({});
    setFindARide(null);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      isSessionReady,
      profile,
      draft,
      requests,
      messages,
      nearbyDrivers,
      users,
      packages,
      packagesReady,
      myPackages,
      findARide,
      matchedPackages,
      seatRequests,
      openSeatRequests,
      pendingSeatRequests,
      myActiveSeatRequest,
      myConfirmedSeatRequest,
      myPendingSeatAsk,
      isOnboardingComplete: Boolean(profile?.onboardingComplete),
      role: profile?.role ?? null,
      updateDraft,
      completeOnboarding,
      createRequest,
      respondToRequest,
      selectRequestDriver,
      acceptRequest,
      rejectRequest,
      confirmRequest,
      cancelRequest,
      sendMessage,
      messagesFor,
      getPublicProfile: getPublicProfileFn,
      getPublicProfileByName: getPublicProfileByNameFn,
      myActiveRequest,
      openRequests,
      resetLocalSession,
      createPackage,
      updatePackage,
      pausePackage,
      resumePackage,
      endPackage,
      saveFindARide,
      clearNeed,
      askToJoin,
      acceptSeatAsk,
      rejectSeatAsk,
      confirmSeatAsk,
      cancelSeatAsk,
    }),
    [
      isSessionReady,
      profile,
      draft,
      requests,
      messages,
      nearbyDrivers,
      users,
      packages,
      packagesReady,
      myPackages,
      findARide,
      matchedPackages,
      seatRequests,
      openSeatRequests,
      pendingSeatRequests,
      myActiveSeatRequest,
      myConfirmedSeatRequest,
      myPendingSeatAsk,
      updateDraft,
      completeOnboarding,
      createRequest,
      respondToRequest,
      selectRequestDriver,
      acceptRequest,
      rejectRequest,
      confirmRequest,
      cancelRequest,
      sendMessage,
      messagesFor,
      getPublicProfileFn,
      getPublicProfileByNameFn,
      myActiveRequest,
      openRequests,
      resetLocalSession,
      createPackage,
      updatePackage,
      pausePackage,
      resumePackage,
      endPackage,
      saveFindARide,
      clearNeed,
      askToJoin,
      acceptSeatAsk,
      rejectSeatAsk,
      confirmSeatAsk,
      cancelSeatAsk,
    ],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used within SessionProvider");
  }
  return context;
}

export type { VehicleType, VehicleInfo, UserRole };
