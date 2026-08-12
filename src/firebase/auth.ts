import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut as fbSignOut, 
  onAuthStateChanged as fbOnAuthStateChanged, 
  User as FirebaseUser,
  updatePassword as fbUpdatePassword
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth as realAuth, db as realDb, isSimulated } from "./firebaseConfig";
import { mockStore } from "./mockStore";
import { UserProfile, UserRole } from "../types";

export interface RegisterData {
  email: string;
  password123: string; // matches input names
  fullname: string;
  role: UserRole;
  department?: string;
  phone?: string;
}

/**
 * Register a new user (usually Student).
 * Creates Auth User and corresponding Firestore user document.
 */
export async function registerUser(data: Omit<UserProfile, "uid" | "createdAt"> & { password123: string }): Promise<UserProfile> {
  if (isSimulated) {
    return mockStore.registerUser(data.email, data.password123, {
      fullname: data.fullname,
      email: data.email,
      role: data.role,
      department: data.department,
      phone: data.phone,
      employeeId: data.employeeId,
      adminId: data.adminId,
    });
  }

  if (!realAuth || !realDb) {
    throw new Error("Firebase Auth/Firestore not initialized");
  }

  // Create auth account
  const userCredential = await createUserWithEmailAndPassword(realAuth, data.email, data.password123);
  const uid = userCredential.user.uid;

  const profile: any = {
    uid,
    fullname: data.fullname,
    email: data.email,
    role: data.role,
    department: data.department || "",
    createdAt: new Date().toISOString(),
  };

  if (data.phone && data.phone.trim()) {
    profile.phone = data.phone.trim();
  }
  if (data.employeeId && data.employeeId.trim()) {
    profile.employeeId = data.employeeId.trim();
  }
  if (data.adminId && data.adminId.trim()) {
    profile.adminId = data.adminId.trim();
  }

  // Create Firestore document in 'users' collection
  await setDoc(doc(realDb, "users", uid), profile);

  return profile as UserProfile;
}

/**
 * Login user via email & password. Retrieves Firestore profile to determine role.
 */
export async function loginUser(email: string, password123: string): Promise<UserProfile> {
  if (isSimulated) {
    return mockStore.signInUser(email, password123);
  }

  if (!realAuth || !realDb) {
    throw new Error("Firebase Auth not initialized");
  }

  const userCredential = await signInWithEmailAndPassword(realAuth, email, password123);
  const uid = userCredential.user.uid;

  // Retrieve user document from firestore to get role
  const docRef = doc(realDb, "users", uid);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    throw new Error("auth/user-not-found-in-database");
  }

  return docSnap.data() as UserProfile;
}

/**
 * Signs out the current user.
 */
export async function logoutUser(): Promise<void> {
  if (isSimulated) {
    return mockStore.signOutUser();
  }

  if (!realAuth) return;
  await fbSignOut(realAuth);
}

/**
 * Subscribes to authentication state changes.
 * Resolves with UserProfile when status changes.
 */
export function subscribeToAuth(callback: (user: UserProfile | null) => void): () => void {
  if (isSimulated) {
    return mockStore.subscribeAuth(callback);
  }

  if (!realAuth || !realDb) {
    callback(null);
    return () => {};
  }

  return fbOnAuthStateChanged(realAuth, async (user: FirebaseUser | null) => {
    if (!user) {
      callback(null);
      return;
    }

    try {
      const docRef = doc(realDb, "users", user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        callback(docSnap.data() as UserProfile);
      } else {
        callback(null);
      }
    } catch (error) {
      console.error("Error fetching user details in auth state change:", error);
      callback(null);
    }
  });
}

/**
 * Update user profile details in Firestore or Simulated Storage.
 */
export async function updateUserProfile(uid: string, data: Partial<UserProfile>): Promise<UserProfile> {
  if (isSimulated) {
    const users = mockStore.getCollection<UserProfile>("sim_users");
    const existing = users[uid];
    if (!existing) {
      throw new Error("User profile not found in simulation database.");
    }
    const updated = { ...existing, ...data };
    await mockStore.saveUser(updated);
    return updated;
  }

  if (!realDb) {
    throw new Error("Firestore not initialized");
  }

  const docRef = doc(realDb, "users", uid);
  await setDoc(docRef, data, { merge: true });

  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) {
    throw new Error("User profile not found after update.");
  }
  return docSnap.data() as UserProfile;
}

/**
 * Change current user's password in Firebase Auth or Simulated Storage.
 */
export async function changeUserPassword(newPassword123: string): Promise<void> {
  if (isSimulated) {
    const userSession = localStorage.getItem("sim_current_session");
    if (!userSession) throw new Error("No active simulation session found.");
    const current: UserProfile = JSON.parse(userSession);
    const credentials = JSON.parse(localStorage.getItem("sim_credentials") || "{}");
    const cred = credentials[current.email.toLowerCase()];
    if (!cred) {
      throw new Error("User credentials not found in simulation database.");
    }
    credentials[current.email.toLowerCase()] = { uid: current.uid, password: newPassword123 };
    localStorage.setItem("sim_credentials", JSON.stringify(credentials));
    return;
  }

  if (!realAuth) {
    throw new Error("Firebase Auth not initialized");
  }

  const user = realAuth.currentUser;
  if (!user) {
    throw new Error("No user is currently signed in");
  }

  await fbUpdatePassword(user, newPassword123);
}
