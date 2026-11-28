
import { createContext, useEffect, useState } from "react";
import { API, authStore } from "../services/api.js";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, updateUser] = useState(() =>
    authStore.get("user", null)
  );

  // Controls the login-required popup.
  const [authPromptOpen, setAuthPromptOpen] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.removeItem("wanderly_login_credentials");
    } catch (error) {
      console.error("Unable to clear legacy login credentials:", error);
    }
  }, []);

  const setUser = (newUser, rememberMe) => {
    if (newUser) {
      const persist = rememberMe ?? authStore.isPersistent();
      const currentToken = authStore.get("token", null);

      const updatedUser = {
        ...newUser,
        token: newUser.token ?? currentToken,
      };

      authStore.set("user", updatedUser, persist);
      authStore.set("token", updatedUser.token, persist);

      updateUser(updatedUser);
      setAuthPromptOpen(false);
    } else {
      authStore.clear();
      updateUser(null);
    }
  };

  // Normal email/password login.
  const login = async (identifier, password, rememberMe = false) => {
    const result = await API.login(
      identifier.trim(),
      password
    );

    const token = result?.token;

    if (!token) {
      throw new Error(
        "No authentication token received from the server."
      );
    }

    const loggedInUser = {
      name: result.name,
      email: result.email,
      role: result.role,
      token,
    };

    setUser(loggedInUser, rememberMe);

    return loggedInUser;
  };

  // Google login using the Firebase ID token.
  const googleLogin = async (idToken) => {
    if (!idToken) {
      throw new Error("Google sign-in did not provide an ID token.");
    }

    const result = await API.googleLogin(idToken);

    if (!result?.token) {
      throw new Error(
        "No authentication token received from the server."
      );
    }

    const loggedInUser = {
      name: result.name,
      email: result.email,
      role: result.role,
      token: result.token,
    };

    // Save the Google login session.
    setUser(loggedInUser, false);

    return loggedInUser;
  };

  // New account registration.
  const register = async (name, email, password) => {
    const result = await API.register(
      name.trim(),
      email.trim(),
      password
    );

    if (!result?.token) {
      throw new Error(
        "Registration succeeded, but no authentication token was received."
      );
    }

    const registeredUser = {
      name: result.name,
      email: result.email,
      role: result.role,
      token: result.token,
    };

    // Automatically log in the newly registered user.
    setUser(registeredUser, false);

    return registeredUser;
  };

  // Logout.
  const logout = () => {
    setUser(null);
  };

  // Call this before any action that requires an account.
  const requireAuth = (action) => {
    if (!user) {
      setAuthPromptOpen(true);
      return false;
    }

    if (typeof action === "function") {
      action();
    }

    return true;
  };

  const closeAuthPrompt = () => {
    setAuthPromptOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        login,
        googleLogin,
        register,
        logout,
        isAdmin: user?.role === "ADMIN",

        // Guest access controls.
        authPromptOpen,
        requireAuth,
        closeAuthPrompt,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
