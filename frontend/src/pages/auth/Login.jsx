
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signInWithPopup } from "firebase/auth";

import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  MapPin,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth.js";
import { auth, googleProvider } from "../../firebase.js";

import "./Login.css";

const TRAVEL_IMAGE =
  "https://images.unsplash.com/photo-1759434190960-87511b2a5e5c?auto=format&fit=crop&w=1200&q=85";

const REMEMBERED_IDENTIFIER_KEY =
  "wanderly_remembered_identifier";

export default function Login() {
  const navigate = useNavigate();

  const { login, googleLogin } = useAuth();

  const [identifier, setIdentifier] = useState(() => {
    try {
      return (
        localStorage.getItem(REMEMBERED_IDENTIFIER_KEY) || ""
      );
    } catch {
      return "";
    }
  });

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Normal username/email login
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!identifier.trim()) {
      setError("Please enter your username or email.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      await login(
        identifier.trim(),
        password,
        rememberMe
      );

      try {
        if (rememberMe) {
          localStorage.setItem(
            REMEMBERED_IDENTIFIER_KEY,
            identifier.trim()
          );
        } else {
          localStorage.removeItem(
            REMEMBERED_IDENTIFIER_KEY
          );
        }
      } catch (storageError) {
        console.error(
          "Unable to save login identifier:",
          storageError
        );
      }

      navigate("/", { replace: true });

    } catch (err) {
      console.error("Login failed:", err);

      const message =
        err?.message ||
        "Unable to sign in. Please check your username or password.";

      setError(
        `${message} If you are new to Wanderly, please create an account first.`
      );
    } finally {
      setLoading(false);
    }
  };

  // Google login using Firebase
  const handleGoogleLogin = async () => {
    setError("");

    try {
      setLoading(true);

      // Open Google's sign-in popup.
      const result = await signInWithPopup(
        auth,
        googleProvider
      );

      // Get Firebase ID token.
      const idToken = await result.user.getIdToken();

      // Send token to Wanderly backend.
      await googleLogin(idToken);

      // Navigate after successful authentication.
      navigate("/", { replace: true });

    } catch (err) {
      console.error("Google login failed:", err);

      setError(
        err?.message ||
        "Google sign-in failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wanderly-login-page">
      <section className="wanderly-card">

        {/* LEFT IMAGE */}
        <div className="wanderly-image-panel">
          <img
            src={TRAVEL_IMAGE}
            alt="Mountain lake travel landscape"
          />

          <div className="wanderly-image-overlay" />

          <Link to="/" className="wanderly-brand">
            wanderly<span>.</span>
          </Link>

          <div className="wanderly-left-content">
            <div className="wanderly-eyebrow">
              Travel differently
            </div>

            <h1 className="wanderly-left-title">
              Go somewhere
              <br />
              <em>worth remembering.</em>
            </h1>

            <p className="wanderly-left-description">
              Discover inspiring destinations, plan
              meaningful journeys, and make every
              trip a story worth telling.
            </p>
          </div>

          <div className="wanderly-location">
            <MapPin size={17} strokeWidth={2} />
            <span>Explore the world with Wanderly</span>
          </div>
        </div>

        {/* RIGHT FORM */}
        <div className="wanderly-form-panel">

          <Link to="/" className="wanderly-home-link">
            <ArrowLeft size={16} strokeWidth={1.8} />
            <span>Home</span>
          </Link>

          <div className="wanderly-form-content">

            <div className="form-eyebrow">
              Welcome back
            </div>

            <h2 className="form-title">
              Sign in
            </h2>

            <p className="form-subtitle">
              Continue your journey with Wanderly.
            </p>

            <form onSubmit={handleSubmit} noValidate>

              {/* USERNAME / EMAIL */}
              <div className="form-group">
                <label
                  htmlFor="identifier"
                  className="form-label"
                >
                  Username or email
                </label>

                <div className="input-wrapper">
                  <UserRound
                    className="input-icon"
                    size={18}
                    strokeWidth={1.8}
                  />

                  <input
                    id="identifier"
                    name="username"
                    type="text"
                    value={identifier}
                    onChange={(event) =>
                      setIdentifier(event.target.value)
                    }
                    placeholder="Username or email"
                    className="wanderly-input"
                    autoComplete="username"
                    autoCapitalize="none"
                    required
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="form-group">
                <label
                  htmlFor="password"
                  className="form-label"
                >
                  Password
                </label>

                <div className="input-wrapper">
                  <LockKeyhole
                    className="input-icon"
                    size={18}
                    strokeWidth={1.8}
                  />

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Enter your password"
                    className="wanderly-input"
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword((current) => !current)
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} strokeWidth={1.8} />
                    ) : (
                      <Eye size={18} strokeWidth={1.8} />
                    )}
                  </button>
                </div>
              </div>

              {/* REMEMBER ME + FORGOT PASSWORD */}
              <div className="remember-row">
                <div className="remember-left">
                  <input
                    id="rememberMe"
                    type="checkbox"
                    className="remember-checkbox"
                    checked={rememberMe}
                    onChange={(event) =>
                      setRememberMe(event.target.checked)
                    }
                  />

                  <label
                    htmlFor="rememberMe"
                    className="remember-label"
                  >
                    Remember me
                  </label>
                </div>

                <Link
                  to="/forgot-password"
                  className="forgot-password-link"
                >
                  Forgot password?
                </Link>
              </div>

              {/* ERROR */}
              {error && (
                <div className="login-error" role="alert">
                  {error}
                </div>
              )}

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                className="login-button"
                disabled={loading}
              >
                <span>
                  {loading ? "Signing in..." : "Sign in"}
                </span>

                {!loading && (
                  <ArrowRight size={18} strokeWidth={2} />
                )}
              </button>

            </form>

            {/* DIVIDER */}
            <div className="social-divider">
              <div className="social-divider-line" />

              <span className="social-divider-text">
                OR CONTINUE WITH
              </span>

              <div className="social-divider-line" />
            </div>

            {/* SOCIAL LOGIN */}
            <div className="social-buttons">

              {/* GOOGLE */}
              <button
                type="button"
                className="social-button google-button"
                aria-label="Continue with Google"
                title="Continue with Google"
                onClick={handleGoogleLogin}
                disabled={loading}
              >
                <svg
                  className="google-logo"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.51 5.51 0 0 1-2.39 3.61v3h3.87c2.27-2.09 3.56-5.17 3.56-8.64Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.87-3c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.79-2.11-6.74-4.95H1.26v3.09A12 12 0 0 0 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.26 14.3A7.23 7.23 0 0 1 4.88 12c0-.8.14-1.57.38-2.3V6.61H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.39l4-3.09Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.76 0 3.34.61 4.59 1.81l3.44-3.44C17.95 1.12 15.24 0 12 0A12 12 0 0 0 1.26 6.61l4 3.09C5.21 6.86 7.87 4.75 12 4.75Z"
                  />
                </svg>
              </button>

              {/* APPLE - NOT ENABLED */}
              <button
                type="button"
                className="social-button apple-button"
                aria-label="Apple sign-in unavailable"
                title="Apple sign-in is unavailable"
                disabled
              >
                <svg
                  className="apple-logo"
                  width="19"
                  height="21"
                  viewBox="0 0 24 28"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M19.67 14.76c.02 3.08 2.7 4.11 2.73 4.12-.02.07-.43 1.47-1.41 2.92-.85 1.25-1.73 2.5-3.12 2.53-1.36.03-1.8-.82-3.36-.82-1.56 0-2.05.8-3.34.85-1.34.05-2.36-1.35-3.22-2.59-1.75-2.54-3.09-7.18-1.29-10.31.89-1.55 2.49-2.53 4.23-2.56 1.31-.03 2.55.89 3.36.89.81 0 2.33-1.1 3.92-.94.67.03 2.55.27 3.75 2.02-.1.06-2.24 1.31-2.22 3.89ZM17.1 7.2c.72-.87 1.21-2.08 1.08-3.29-1.04.04-2.29.69-3.04 1.55-.66.76-1.24 1.98-1.08 3.16 1.16.09 2.34-.59 3.04-1.42Z" />
                </svg>
              </button>

              {/* FACEBOOK - NOT ENABLED */}
              <button
                type="button"
                className="social-button facebook-button"
                aria-label="Facebook sign-in unavailable"
                title="Facebook sign-in is unavailable"
                disabled
              >
                <svg
                  className="facebook-logo"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.18 10.13 24V15.56H7.08v-3.49h3.05V9.41c0-3.03 1.79-4.7 4.56-4.7 1.32 0 2.7.24 2.7.24v2.98h-1.52c-1.5 0-1.97.94-1.97 1.9v2.24h3.35l-.54 3.49H13.9V24C19.61 23.18 24 18.1 24 12.07Z"
                  />
                </svg>
              </button>

            </div>

            <p className="social-unavailable-note">
              Sign in securely with your Google account.
            </p>

            {/* REGISTER */}
            <div className="create-account">
              <span>Don’t have an account?</span>

              <Link to="/register">
                Create an account
              </Link>
            </div>

          </div>
        </div>
      </section>
    </div>
  );
}
