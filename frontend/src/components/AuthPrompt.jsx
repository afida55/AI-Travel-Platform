
import { useContext } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";

export default function AuthPrompt() {
  const {
    authPromptOpen,
    closeAuthPrompt,
  } = useContext(AuthContext);

  if (!authPromptOpen) return null;

  return (
    <div className="auth-prompt-overlay" onClick={closeAuthPrompt}>
      <div
        className="auth-prompt-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="auth-prompt-close"
          onClick={closeAuthPrompt}
          aria-label="Close"
        >
          ×
        </button>

        <h2>Login Required</h2>

        <p>
          Please log in or create an account to use this feature.
        </p>

        <div className="auth-prompt-actions">
          <Link
            to="/login"
            className="auth-prompt-login"
            onClick={closeAuthPrompt}
          >
            Log In
          </Link>

          <Link
            to="/register"
            className="auth-prompt-register"
            onClick={closeAuthPrompt}
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
