
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  CheckCircle2,
  LockKeyhole,
} from "lucide-react";

import { API } from "../../services/api.js";
import "./ForgotPassword.css";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");

    if (!email.trim()) {
      setMessage("Please enter your registered email address.");
      return;
    }

    setLoading(true);

    try {
      const response = await API.forgotPassword(email.trim());

      setMessage(
        response.message ||
        "If an eligible account exists, a password reset link will be sent."
      );
    } catch (error) {
      setMessage(
        error.message || "Unable to send the reset link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wanderly-forgot-page">
      <section className="forgot-card">

        <div className="forgot-image-panel">
          <div className="forgot-image-overlay" />

          <Link to="/" className="forgot-brand">
            wanderly<span>.</span>
          </Link>

          <div className="forgot-image-content">
            <div className="forgot-eyebrow">
              YOUR NEXT JOURNEY AWAITS
            </div>

            <h1>
              Every journey
              <br />
              <em>starts somewhere.</em>
            </h1>

            <p>
              Your adventures are waiting.
              Get back to discovering the world
              with Wanderly.
            </p>
          </div>
        </div>

        <div className="forgot-form-panel">

          <Link to="/login" className="forgot-back-link">
            <ArrowLeft size={16} />
            Back to sign in
          </Link>

          <div className="forgot-form-content">

            <div className="forgot-icon">
              <LockKeyhole size={25} />
            </div>

            <div className="forgot-form-eyebrow">
              ACCOUNT RECOVERY
            </div>

            <h2>Forgot password?</h2>

            <p className="forgot-description">
              No worries! Enter the email address
              associated with your account and we'll
              help you reset your password.
            </p>

            <form onSubmit={handleSubmit} noValidate>

              <label htmlFor="forgot-email">
                Email address
              </label>

              <div className="forgot-input-wrapper">
                <Mail size={18} />

                <input
                  id="forgot-email"
                  type="email"
                  name="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setMessage("");
                  }}
                  autoComplete="email"
                  required
                />
              </div>

              {message && (
                <div className="forgot-message" role="alert">
                  {message}
                </div>
              )}

              <button
                type="submit"
                className="forgot-submit-button"
                disabled={loading}
              >
                <span>
                  {loading ? "Please wait..." : "Send reset link"}
                </span>
                {!loading && <ArrowRight size={18} />}
              </button>

            </form>

            <div className="forgot-bottom">
              Remember your password?
              <Link to="/login">Sign in</Link>
            </div>

            <div className="forgot-security">
              <CheckCircle2 size={15} />
              <span>Your account security matters to us.</span>
            </div>

          </div>
        </div>
      </section>
    </div>
  );
}
