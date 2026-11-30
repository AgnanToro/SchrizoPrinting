import { createContext, useContext, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { me } from "@/lib/fns/auth.functions";
import type { AuthUser } from "@/server/auth";

type AuthState = {
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  refresh: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["auth-me"],
    queryFn: () => me(),
    staleTime: 0,
  });

  async function refresh() {
    await qc.invalidateQueries({ queryKey: ["auth-me"] });
    await router.invalidate();
  }

  return (
    <AuthContext.Provider value={{ user: data?.user ?? null, loading: isLoading, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useStoreAuth = () => useContext(AuthContext);
