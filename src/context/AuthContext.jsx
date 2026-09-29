import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";

import {
  getFunctions,
  httpsCallable,
} from "firebase/functions";

import { auth } from "../firebase/config";
import { getUserProfile } from "../services/userService";

const AuthContext = createContext();

const functions = getFunctions();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (currentUser) => {
        try {
          setLoading(true);
          setUser(currentUser);

          if (!currentUser) {
            setProfile(null);
            setAuthorized(false);
            return;
          }

          let userProfile = await getUserProfile(
            currentUser.uid
          );

          /*
           * If the user doesn't have a profile yet,
           * try to claim a pending invitation.
           */
          if (!userProfile) {
            try {
              const claimUserInvitation =
                httpsCallable(
                  functions,
                  "claimUserInvitation"
                );

              const result =
                await claimUserInvitation();

              if (result.data?.profile) {
                userProfile =
                  result.data.profile;
              }
            } catch (inviteError) {
              console.error(
                "Could not claim invitation:",
                inviteError
              );
            }
          }

          /*
           * Still no profile means this Google account
           * has not been authorized.
           */
          if (!userProfile) {
            setProfile(null);
            setAuthorized(false);
            return;
          }

          if (userProfile.active !== true) {
            setProfile(userProfile);
            setAuthorized(false);
            return;
          }

          const validRole =
            userProfile.role === "ADMIN" ||
            userProfile.role === "EDITOR";

          if (!validRole) {
            setProfile(userProfile);
            setAuthorized(false);
            return;
          }

          setProfile(userProfile);
          setAuthorized(true);

        } catch (error) {
          console.error(
            "Error loading user profile:",
            error
          );

          setProfile(null);
          setAuthorized(false);
        } finally {
          setLoading(false);
        }
      }
    );

    return unsubscribe;
  }, []);

  const loginWithGoogle = async () => {
    const provider =
      new GoogleAuthProvider();

    const result =
      await signInWithPopup(
        auth,
        provider
      );

    return result.user;
  };

  const logout = async () => {
    await signOut(auth);

    setUser(null);
    setProfile(null);
    setAuthorized(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role: profile?.role || null,
        authorized,
        loading,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}