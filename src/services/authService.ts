import { loginUser, registerUser, logoutUser, subscribeToAuth, updateUserProfile, changeUserPassword } from "../firebase/auth";
import { UserProfile, UserRole } from "../types";

export const authService = {
  /**
   * Log in a user.
   */
  async login(email: string, password123: string): Promise<UserProfile> {
    return await loginUser(email, password123);
  },

  /**
   * Register a user.
   */
  async register(profile: Omit<UserProfile, "uid" | "createdAt"> & { password123: string }): Promise<UserProfile> {
    return await registerUser(profile);
  },

  /**
   * Log out.
   */
  async logout(): Promise<void> {
    return await logoutUser();
  },

  /**
   * Subscribe to state.
   */
  onAuthStateChanged(callback: (user: UserProfile | null) => void): () => void {
    return subscribeToAuth(callback);
  },

  /**
   * Update profile.
   */
  async updateProfile(uid: string, data: Partial<UserProfile>): Promise<UserProfile> {
    return await updateUserProfile(uid, data);
  },

  /**
   * Change password.
   */
  async changePassword(newPassword123: string): Promise<void> {
    return await changeUserPassword(newPassword123);
  }
};
