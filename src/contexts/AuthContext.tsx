import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { authService } from "../services/authService";
import { UserProfile, UserRole } from "../types";
import { isSimulated } from "../firebase/firebaseConfig";

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  error: string | null;
  isSimulatedMode: boolean;
  login: (email: string, password123: string) => Promise<UserProfile>;
  register: (profile: Omit<UserProfile, "uid" | "createdAt"> & { password123: string }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  clearError: () => void;
  updateProfile: (profileData: Partial<UserProfile>) => Promise<void>;
  changePassword: (newPassword123: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Subscribe to auth changes
    const unsubscribe = authService.onAuthStateChanged((profile) => {
      setUser(profile);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password123: string): Promise<UserProfile> => {
    setLoading(true);
    setError(null);
    try {
      const profile = await authService.login(email, password123);
      setUser(profile);
      return profile;
    } catch (err: any) {
      let friendlyError = err.message || "Failed to log in. Please check your credentials.";
      if (err.code === "auth/invalid-credential" || err.message?.includes("invalid-credential")) {
        friendlyError = "Incorrect email or password.";
      } else if (err.code === "auth/user-not-found" || err.message?.includes("user-not-found")) {
        friendlyError = "No account found with this email.";
      } else if (err.code === "auth/user-not-found-in-database" || err.message?.includes("user-not-found-in-database")) {
        friendlyError = "Account exists but profile metadata was not found.";
      }
      setError(friendlyError);
      throw new Error(friendlyError);
    } finally {
      setLoading(false);
    }
  };

  const register = async (profile: Omit<UserProfile, "uid" | "createdAt"> & { password123: string }): Promise<UserProfile> => {
    setLoading(true);
    setError(null);
    try {
      const newProfile = await authService.register(profile);
      setUser(newProfile);
      return newProfile;
    } catch (err: any) {
      let friendlyError = err.message || "Failed to register. Please try again.";
      if (err.code === "auth/email-already-in-use" || err.message?.includes("email-already-in-use")) {
        friendlyError = "An account with this email already exists.";
      } else if (err.code === "auth/weak-password" || err.message?.includes("weak-password")) {
        friendlyError = "Password should be at least 6 characters.";
      }
      setError(friendlyError);
      throw new Error(friendlyError);
    } finally {
      setLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      await authService.logout();
      setUser(null);
    } catch (err: any) {
      console.error("Error signing out:", err);
      setError("Failed to log out. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (profileData: Partial<UserProfile>): Promise<void> => {
    if (!user) throw new Error("No authenticated user to update");
    setLoading(true);
    setError(null);
    try {
      const updatedProfile = await authService.updateProfile(user.uid, profileData);
      setUser(updatedProfile);
    } catch (err: any) {
      setError(err.message || "Failed to update profile");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async (newPassword123: string): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      await authService.changePassword(newPassword123);
    } catch (err: any) {
      setError(err.message || "Failed to change password");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        isSimulatedMode: isSimulated,
        login,
        register,
        logout,
        clearError,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
