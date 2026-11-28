
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  LockKeyhole,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";

import { API } from "../../services/api.js";
import "./ResetPassword.css";

export default function ResetPassword() {
  const location = useLocation();

  const token = new URLSearchParams(location.search).get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setSuccess(false);

    if (!token) {
      setMessage("Invalid reset link. Please request a new one.");
      return;
    }

    if (password.length < 6) {
      setMessage("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await API.resetPassword(token, password);

      setSuccess(true);
      setMessage(
        response.message || "Your password has been reset successfully."
      );

      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setMessage(
        error.message || "Unable to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wanderly-reset-page">
      <section className="reset-card">

        <div className="reset-image-panel">
          <div className="reset-image-overlay" />

          <Link to="/" className="reset-brand">
            wanderly<span>.</span>
          </Link>

          <div className="reset-image-content">
            <div className="reset-eyebrow">
              YOUR NEXT JOURNEY AWAITS
            </div>

            <h1>
              A fresh start,
              <br />
              <em>a new adventure.</em>
            </h1>

            <p>
              Set a new password and get ready
              to explore the world again with Wanderly.
            </p>
          </div>
        </div>

        <div className="reset-form-panel">

          <Link to="/login" className="reset-back-link">
            <ArrowLeft size={16} />
            Back to sign in
          </Link>

          <div className="reset-form-content">

            <div className="reset-icon">
              <LockKeyhole size={25} />
            </div>

            <div className="reset-form-eyebrow">
              ACCOUNT RECOVERY
            </div>

            <h2>Create new password</h2>

            <p className="reset-description">
              Choose a strong new password for your
              Wanderly account.
            </p>

            {!success && (
              <form onSubmit={handleSubmit} noValidate>

                <label htmlFor="new-password">
                  New password
                </label>

                <div className="reset-input-wrapper">
                  <LockKeyhole size={18} />

                  <input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter new password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setMessage("");
                    }}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="reset-eye-button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <label htmlFor="confirm-password">
                  Confirm new password
                </label>

                <div className="reset-input-wrapper">
                  <LockKeyhole size={18} />

                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setMessage("");
                    }}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="reset-eye-button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>

                <p className="reset-password-hint">
                  Password must contain at least 6 characters.
                </p>

                {message && (
                  <div className="reset-message" role="alert">
                    {message}
                  </div>
                )}

                <button
                  type="submit"
                  className="reset-submit-button"
                  disabled={loading || !token}
                >
                  <span>
                    {loading ? "Please wait..." : "Reset password"}
                  </span>

                  {!loading && <ArrowRight size={18} />}
                </button>

              </form>
            )}

            {success && (
              <div className="reset-success">
                <CheckCircle2 size={38} />

                <div className="reset-success-message">
                  {message}
                </div>

                <Link to="/login" className="reset-login-button">
                  Continue to sign in
                  <ArrowRight size={18} />
                </Link>
              </div>
            )}

            {!success && (
              <div className="reset-bottom">
                Remember your password?
                <Link to="/login">Sign in</Link>
              </div>
            )}

            <div className="reset-security">
              <CheckCircle2 size={15} />
              <span>Your account security matters to us.</span>
            </div>

          </div>
        </div>
      </section>
    </div>
  );
}
