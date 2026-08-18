import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { userDtoSchema, type UserDto } from "@dkr/shared";
import { apiClient, setAccessToken } from "../../lib/apiClient";
import { AuthContext, type AuthContextValue, type LoginInput } from "./auth-context";

async function fetchMe(): Promise<UserDto | null> {
  try {
    const response = await apiClient.get("/auth/me");
    return userDtoSchema.parse(response.data);
  } catch {
    return null;
  }
}

/** Exchanges the httpOnly refresh cookie (if any) for a fresh access token, silently. */
async function silentRefresh(): Promise<void> {
  try {
    const response = await apiClient.post<{ accessToken: string }>("/auth/refresh");
    setAccessToken(response.data.accessToken);
  } catch {
    setAccessToken(null);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // The access token only ever lives in memory, so a hard page reload loses it — attempt a
  // silent refresh via the httpOnly cookie before rendering any auth-dependent route.
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    void silentRefresh().finally(() => setBootstrapped(true));
  }, []);

  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchMe,
    enabled: bootstrapped,
    retry: false,
    staleTime: 60_000,
  });

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: LoginInput): Promise<UserDto> => {
      const response = await apiClient.post("/auth/login", { email, password });
      setAccessToken(response.data.accessToken as string);
      return userDtoSchema.parse(response.data.user);
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["auth", "me"], user);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async (): Promise<void> => {
      await apiClient.post("/auth/logout");
      setAccessToken(null);
    },
    onSuccess: () => {
      queryClient.setQueryData(["auth", "me"], null);
    },
  });

  const value: AuthContextValue = {
    user: meQuery.data ?? null,
    isLoading: !bootstrapped || meQuery.isLoading,
    login: (input) => loginMutation.mutateAsync(input),
    logout: () => logoutMutation.mutateAsync(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
