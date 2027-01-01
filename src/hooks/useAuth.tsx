import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useThemeDraft } from "@/lib/themePreview";
import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;
export type Capsule = Tables<"capsules">;
export type CapsuleMembership = Tables<"capsule_members"> & {
  capsule: Capsule;
};

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  memberships: CapsuleMembership[];
  activeMembership: CapsuleMembership | null;
  activeCapsule: Capsule | null;
  isLoading: boolean;
  hasCapsule: boolean;
  isCapsuleOwner: boolean;
  /** Owner or admin: can rename the capsule and change how it looks. */
  isCapsuleAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  createCapsule: (input: {
    name: string;
    type: Capsule["type"];
  }) => Promise<Capsule>;
  joinCapsule: (inviteCode: string) => Promise<string>;
  setActiveCapsuleId: (capsuleId: string) => void;
  refreshCapsules: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const ACTIVE_CAPSULE_KEY = "timecapsule-active-capsule";

async function ensureProfile(user: User) {
  const email = user.email?.toLowerCase() ?? "";

  const { data: existingProfile, error: existingProfileError } = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (existingProfileError) throw existingProfileError;

  if (existingProfile) {
    const { error } = await supabase
      .from("profiles")
      .update({ email })
      .eq("id", user.id);

    if (error) throw error;
    return;
  }

  const payload = {
    id: user.id,
    email,
    display_name:
      user.user_metadata?.display_name ??
      user.user_metadata?.name ??
      user.email?.split("@")[0] ??
      "Memory keeper",
  };

  const { error } = await supabase.from("profiles").insert(payload);
  if (error) throw error;
}

async function fetchProfile(userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) throw error;
  return data as Profile;
}

async function fetchMemberships(userId: string) {
  const { data, error } = await supabase
    .from("capsule_members")
    .select("*, capsule:capsules(*)")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as CapsuleMembership[];
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [memberships, setMemberships] = useState<CapsuleMembership[]>([]);
  const [activeCapsuleId, setActiveCapsuleIdState] = useState<string | null>(() => {
    return localStorage.getItem(ACTIVE_CAPSULE_KEY);
  });
  const [isLoading, setIsLoading] = useState(true);
  // The person whose capsules are already loaded, so repeat sign-in events for them do not blank the page.
  const loadedUserRef = useRef<string | null>(null);

  const loadCapsuleState = async (user: User) => {
    await ensureProfile(user);

    const [nextProfile, nextMemberships] = await Promise.all([
      fetchProfile(user.id),
      fetchMemberships(user.id),
    ]);

    setProfile(nextProfile);
    setMemberships(nextMemberships);

    const availableCapsuleIds = new Set(nextMemberships.map((membership) => membership.capsule_id));
    const preferredCapsuleId =
      activeCapsuleId && availableCapsuleIds.has(activeCapsuleId)
        ? activeCapsuleId
        : nextMemberships[0]?.capsule_id ?? null;

    setActiveCapsuleIdState(preferredCapsuleId);

    if (preferredCapsuleId) {
      localStorage.setItem(ACTIVE_CAPSULE_KEY, preferredCapsuleId);
    } else {
      localStorage.removeItem(ACTIVE_CAPSULE_KEY);
    }
  };

  useEffect(() => {
    let mounted = true;

    const syncSession = async (nextSession: Session | null) => {
      if (!mounted) return;

      // Token refreshes and sign-in events from another window (such as the Customize live preview)
      // arrive for a person already loaded: keep the page up instead of flashing to a blank screen.
      if (nextSession?.user && nextSession.user.id === loadedUserRef.current) {
        setSession(nextSession);
        return;
      }

      setIsLoading(true);
      setSession(nextSession);

      if (!nextSession?.user) {
        loadedUserRef.current = null;
        setProfile(null);
        setMemberships([]);
        setActiveCapsuleIdState(null);
        setIsLoading(false);
        return;
      }

      try {
        await loadCapsuleState(nextSession.user);
        loadedUserRef.current = nextSession.user.id;
      } catch (error) {
        console.error("Failed to load capsule state", error);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      void syncSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void syncSession(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Keep every member in sync: when anyone saves theme/customization changes on the
  // capsule row, reload so the new look shows up here without a manual refresh.
  useEffect(() => {
    if (!session?.user || !activeCapsuleId) return;
    const user = session.user;
    const channel = supabase
      .channel(`capsule-theme-${activeCapsuleId}-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "capsules",
          filter: `id=eq.${activeCapsuleId}`,
        },
        () => {
          void loadCapsuleState(user).catch((error) =>
            console.error("Failed to sync capsule changes", error)
          );
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [session?.user?.id, activeCapsuleId]);

  const savedCapsule =
    memberships.find((membership) => membership.capsule_id === activeCapsuleId)?.capsule ?? null;
  // Inside the Customize page's live preview, unsaved choices sit on top of the saved capsule.
  const themeDraft = useThemeDraft();
  const activeCapsule = useMemo(
    () => (savedCapsule && themeDraft ? ({ ...savedCapsule, ...themeDraft } as Capsule) : savedCapsule),
    [savedCapsule, themeDraft],
  );
  const activeMembership =
    memberships.find((membership) => membership.capsule_id === activeCapsuleId) ?? null;

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      memberships,
      activeMembership,
      activeCapsule,
      isLoading,
      hasCapsule: memberships.length > 0,
      isCapsuleOwner: activeMembership?.role === "owner",
      isCapsuleAdmin: activeMembership?.role === "owner" || activeMembership?.role === "admin",
      signIn: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      },
      signUp: async (email, password) => {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          // Send confirmation links back to the site the person signed up on.
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
      },
      signOut: async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        localStorage.removeItem(ACTIVE_CAPSULE_KEY);
      },
      createCapsule: async ({ name, type }) => {
        if (!session?.user) throw new Error("You must be signed in");

        const trimmedName = name.trim();
        const fallbackName =
          type === "couple"
            ? `${profile?.display_name ?? "Our"} Capsule`
            : `${profile?.display_name ?? "Our"} Group Capsule`;

        const { data: capsule, error: capsuleError } = await supabase
          .from("capsules")
          .insert({
            name: trimmedName || fallbackName,
            type,
            created_by: session.user.id,
            theme_mood: type === "group" ? "azure-skies" : "twilight-reverie",
          })
          .select("*")
          .single();

        if (capsuleError) throw capsuleError;

        const { error: membershipError } = await supabase.from("capsule_members").insert({
          capsule_id: capsule.id,
          user_id: session.user.id,
          role: "owner",
        });

        if (membershipError) {
          // Don't leave behind a capsule the creator can't see or manage.
          await supabase.from("capsules").delete().eq("id", capsule.id);
          throw membershipError;
        }

        await loadCapsuleState(session.user);
        return capsule as Capsule;
      },
      joinCapsule: async (inviteCode) => {
        if (!session?.user) throw new Error("You must be signed in");

        const { data, error } = await supabase.rpc("join_capsule_by_code", {
          invite_code_input: inviteCode.trim().toUpperCase(),
        });

        if (error) throw error;
        // The database returns null for an unknown code so that the failed attempt is still counted.
        if (!data) throw new Error("Invalid invite code");
        await loadCapsuleState(session.user);
        return data as string;
      },
      setActiveCapsuleId: (capsuleId) => {
        setActiveCapsuleIdState(capsuleId);
        localStorage.setItem(ACTIVE_CAPSULE_KEY, capsuleId);
      },
      refreshCapsules: async () => {
        if (!session?.user) return;
        await loadCapsuleState(session.user);
      },
    }),
    [activeCapsule, activeMembership, isLoading, memberships, profile, session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
