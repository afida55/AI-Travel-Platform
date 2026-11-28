
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth.js";
import "./Register.css";

const TRAVEL_IMAGE =
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=85";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (
      !username.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      setError("Please complete all fields.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password.length > 100) {
      setError("Password must be 100 characters or fewer.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      // Register and automatically authenticate the new user.
      await register(
        username.trim(),
        email.trim(),
        password
      );

      // Go directly to the homepage.
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.message || "Unable to create your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wanderly-register-page">
      <div className="wanderly-register-card">

        {/* LEFT IMAGE PANEL */}
        <div
          className="wanderly-register-image-panel"
          style={{
            backgroundImage: `url("${TRAVEL_IMAGE}")`,
          }}
        >
          <div className="register-image-overlay">
            <Link to="/" className="register-brand">
              <span className="register-brand-icon">
                <ArrowRight size={20} />
              </span>
              <span>Wanderly</span>
            </Link>

            <div className="register-image-content">
              <span className="register-image-eyebrow">
                DISCOVER THE WORLD
              </span>

              <h1>Your next adventure awaits.</h1>

              <p>
                Create your account and start exploring
                extraordinary destinations, unforgettable
                experiences, and journeys worth remembering.
              </p>
            </div>

            <div className="register-image-footer">
              Your journey begins here.
            </div>
          </div>
        </div>

        {/* RIGHT FORM PANEL */}
        <div className="wanderly-register-form-panel">
          <div className="wanderly-register-form-content">

            <Link to="/" className="register-back-link">
              <ArrowLeft size={16} />
              <span>Back to Home</span>
            </Link>

            <div className="register-heading">
              <span className="register-eyebrow">
                JOIN WANDERLY
              </span>

              <h2>Create your account</h2>

              <p>
                Sign up and start planning your next journey.
              </p>
            </div>

            <form onSubmit={handleSubmit}>

              {/* USERNAME */}
              <div className="register-form-group">
                <label className="register-label">
                  Username
                </label>

                <div className="wanderly-register-input">
                  <UserRound size={18} />

                  <input
                    type="text"
                    name="username"
                    placeholder="Choose a username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    maxLength={50}
                    required
                  />
                </div>
              </div>

              {/* EMAIL */}
              <div className="register-form-group">
                <label className="register-label">
                  Email address
                </label>

                <div className="wanderly-register-input">
                  <Mail size={18} />

                  <input
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    maxLength={255}
                    required
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="register-form-group">
                <label className="register-label">
                  Password
                </label>

                <div className="wanderly-register-input">
                  <LockKeyhole size={18} />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="new-password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={6}
                    maxLength={100}
                    required
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {/* CONFIRM PASSWORD */}
              <div className="register-form-group">
                <label className="register-label">
                  Confirm password
                </label>

                <div className="wanderly-register-input">
                  <LockKeyhole size={18} />

                  <input
                    type={
                      showConfirmPassword ? "text" : "password"
                    }
                    name="confirm-password"
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    minLength={6}
                    maxLength={100}
                    required
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {/* ERROR MESSAGE */}
              {error && (
                <div className="register-error">
                  {error}
                </div>
              )}

              {/* SUBMIT */}
              <button
                type="submit"
                className="register-button"
                disabled={loading}
              >
                <span>
                  {loading ? "Creating account..." : "Create account"}
                </span>

                {!loading && <ArrowRight size={18} />}
              </button>

            </form>

            <div className="register-login-link">
              Already have an account?{" "}
              <Link to="/login">Sign in</Link>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
