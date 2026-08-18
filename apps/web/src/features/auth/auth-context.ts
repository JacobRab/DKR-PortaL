import { createContext } from "react";
import type { UserDto } from "@dkr/shared";

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthContextValue {
  user: UserDto | null;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<UserDto>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
