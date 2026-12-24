import { createContext, useContext } from 'react';
import type { LoginPayload, RegisterPayload } from '../api/auth';
import type { Student } from '../types';

export interface AuthContextValue {
  student: Student | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<Student>;
  register: (payload: RegisterPayload) => Promise<Student>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<Student | null>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
