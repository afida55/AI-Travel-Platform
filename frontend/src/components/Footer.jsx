
import { useState } from "react";
import { Link } from "react-router-dom";
import "./Footer.css";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleSubscribe = (e) => {
    e.preventDefault();

    if (!email.trim()) {
      setMessage("Please enter your email address.");
      return;
    }

    setMessage(
      "Newsletter subscriptions will be available when the backend is connected."
    );
  };

  return (
    <footer className="wanderly-footer">
      <div className="footer-main">
        <div className="footer-about">
          <Link to="/" className="footer-brand">
            <span className="footer-brand-icon">W</span>
            <span>Wanderly</span>
          </Link>

          <p>
            Discover remarkable destinations, find unforgettable experiences,
            and plan your next adventure with confidence.
          </p>

          <div className="footer-tagline">
            <span aria-hidden="true">✦</span>
            Your journey starts here.
          </div>
        </div>

        <div className="footer-column">
          <h4>Explore</h4>
          <Link to="/">Home</Link>
          <Link to="/destinations">Destinations</Link>
          <Link to="/cart">My cart</Link>
          <Link to="/orders">My bookings</Link>
        </div>

        <div className="footer-column">
          <h4>Your account</h4>
          <Link to="/login">Log in</Link>
          <Link to="/register">Create account</Link>
          <Link to="/orders">Manage bookings</Link>
          <Link to="/profile">My profile</Link>
        </div>

        <div className="footer-newsletter">
          <h4>Travel inspiration</h4>
          <p>
            Stay connected for travel inspiration, destination ideas, and
            platform updates.
          </p>

          <form className="newsletter-form" onSubmit={handleSubscribe}>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setMessage("");
              }}
              placeholder="Your email address"
              aria-label="Your email address"
              required
            />

            <button type="submit" aria-label="Subscribe">
              →
            </button>
          </form>

          {message && (
            <p className="newsletter-message" role="status">
              {message}
            </p>
          )}
        </div>
      </div>

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} Wanderly. All rights reserved.</p>
        <p>Made for curious travelers.</p>
      </div>
    </footer>
  );
}