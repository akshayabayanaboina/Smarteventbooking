import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type AuthValue = {
  session: Session | null;
  ready: boolean;
  userId: string | null;
  name: string;
  isOrganiser: boolean;
  isAdmin: boolean;
};

const AuthContext = createContext<AuthValue>({
  session: null,
  ready: false,
  userId: null,
  name: "",
  isOrganiser: false,
  isAdmin: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  const userId = session?.user.id ?? null;
  const roles = useQuery({
    queryKey: ["roles", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId!);
      if (error) throw new Error(error.message);
      return data.map((r) => r.role);
    },
  });
  const list = roles.data ?? [];
  const meta = session?.user.user_metadata as { full_name?: string } | undefined;

  return (
    <AuthContext.Provider
      value={{
        session,
        ready,
        userId,
        name: meta?.full_name || session?.user.email || "",
        isOrganiser: list.includes("organiser") || list.includes("admin"),
        isAdmin: list.includes("admin"),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
