import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  fetchCurrentStudent,
  loginStudent,
  logoutStudent,
  registerStudent,
  type LoginPayload,
  type RegisterPayload,
} from '../api/auth';
import {
  getStoredToken,
  setStoredToken,
  subscribeUnauthorized,
} from '../api/client';
import type { Student } from '../types';
import { AuthContext } from './authContextStore';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [student, setStudent] = useState<Student | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    return subscribeUnauthorized(() => {
      setStudent(null);
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      const token = getStoredToken();
      if (!token) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const profile = await fetchCurrentStudent();
        if (active) setStudent(profile);
      } catch {
        setStoredToken(null);
        if (active) setStudent(null);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void hydrateSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await loginStudent(payload);
    setStoredToken(res.access_token);
    setStudent(res.student);
    return res.student;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await registerStudent(payload);
    setStoredToken(res.access_token);
    setStudent(res.student);
    return res.student;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await logoutStudent();
      }
    } catch {
      // Clear local session even if server call fails
    } finally {
      setStoredToken(null);
      setStudent(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!getStoredToken()) return null;
    try {
      const profile = await fetchCurrentStudent();
      setStudent(profile);
      return profile;
    } catch {
      return null;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        student,
        isLoading,
        isAuthenticated: student !== null,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
