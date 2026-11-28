import { useContext, useState, useEffect } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";

import { Link, useParams, useNavigate } from "react-router-dom";
import { CFG, API } from "../../services/api.js";
import { useCart } from "../../hooks/useCart.js";
import "./AttractionDetail.css";

function getField(item, ...keys) {
  for (const key of keys) {
    const value = item?.[key];
    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }
  return null;
}

function formatPrice(value, currency = "CNY") {
  if (value === null || value === undefined || value === "") {
    return "Not available";
  }

  if (Number(value) === 0) return "Free";

  const amount = Number(value);

  if (!Number.isNaN(amount)) {
    return `${currency === "CNY" ? "¥" : currency + " "}${amount.toFixed(2)}`;
  }

  return value;
}

export default function AttractionDetail() {
  const { requireAuth } = useContext(AuthContext);
  const { id } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();

  const [attraction, setAttraction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  const [visitDate, setVisitDate] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [adding, setAdding] = useState(false);

  const [isWishlisted, setIsWishlisted] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistError, setWishlistError] = useState("");

  const today = new Date();
  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  useEffect(() => {
    let cancelled = false;

    async function loadAttraction() {
      try {
        setLoading(true);
        setError("");
        setImageFailed(false);

        const response = await fetch(`${CFG.BASE}/attractions/${id}`);

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "Attraction not found."
              : `Unable to load attraction (${response.status}).`
          );
        }

        const data = await response.json();

        if (!cancelled) {
          setAttraction(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load attraction.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAttraction();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Check whether this attraction is already in the wishlist.
  useEffect(() => {
    let cancelled = false;

    async function checkWishlist() {
      try {
        const result = await API.wishlist();

        const items = Array.isArray(result)
          ? result
          : result?.items || result?.attractions || [];

        const saved = items.some((item) => {
          const itemId = item.attractionId ?? item.attraction?.id ?? item.id;
          const itemType = String(item.itemType ?? item.type ?? "").toUpperCase();

          return (
            String(itemId) === String(id) &&
            (itemType === "ATTRACTION" ||
              item.attractionId != null ||
              item.attraction != null)
          );
        });

        if (!cancelled) {
          setIsWishlisted(saved);
        }
      } catch (err) {
        console.error("Unable to check wishlist:", err);
      }
    }

    checkWishlist();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleWishlist = async () => {
    if (wishlistLoading) return;

    try {
      setWishlistLoading(true);
      setWishlistError("");

      if (isWishlisted) {
        await API.removeAttractionWishlist(id);
        setIsWishlisted(false);
      } else {
        await API.addAttractionWishlist(id);
        setIsWishlisted(true);
      }
    } catch (err) {
      setWishlistError(err.message || "Unable to update wishlist.");
    } finally {
      setWishlistLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="attraction-detail">
        Loading attraction...
      </main>
    );
  }

  if (error || !attraction) {
    return (
      <main className="attraction-detail">
        <p>{error || "Attraction not found."}</p>
        <Link to="/destinations">Back to destinations</Link>
      </main>
    );
  }

  const image = getField(
    attraction,
    "img",
    "imageUrl",
    "image",
    "coverImage",
    "image_url"
  );

  const price = getField(
    attraction,
    "entryFee",
    "entry_fee",
    "ticketPrice",
    "ticket_price",
    "price"
  );

  const currency = getField(attraction, "currency") || "CNY";
  const rating = getField(attraction, "rating");
  const address = getField(attraction, "address");

  const duration = getField(
    attraction,
    "visitingDuration",
    "visiting_duration",
    "visitingTime",
    "visitDuration"
  );

  const openingHours = getField(
    attraction,
    "openingHours",
    "opening_hours"
  );

  const ticketInfo = getField(
    attraction,
    "ticketInfo",
    "ticket_info"
  );

  const handleAddToCart = () => {
    if (!requireAuth()) return;
    setMessage("");

    if (!visitDate) {
      setMessage("Please select your visit date.");
      return;
    }

    if (visitDate < minDate) {
      setMessage("Please select today or a future date.");
      return;
    }

    if (
      !Number.isInteger(Number(quantity)) ||
      Number(quantity) < 1 ||
      Number(quantity) > 10
    ) {
      setMessage("Please select between 1 and 10 tickets.");
      return;
    }

    if (
      price === null ||
      Number.isNaN(Number(price)) ||
      Number(price) < 0
    ) {
      setMessage("Ticket price is currently unavailable.");
      return;
    }

    try {
      setAdding(true);

      add({
        type: "ATTRACTION",
        id: Number(attraction.id),
        date: visitDate,
        qty: Number(quantity),
      });

      setMessage("Added to cart successfully!");
    } catch (err) {
      setMessage(err.message || "Unable to add attraction to cart.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <main className="attraction-detail">
      <Link to="/destinations" className="attraction-back-link">
        ← Back to destinations
      </Link>

      <div className="attraction-page-layout">
        {/* LEFT COLUMN */}
        <section className="attraction-left-column">
          <div className="attraction-image-wrapper">
            {image && !imageFailed ? (
              <img
                src={image}
                alt={attraction.name || "Attraction"}
                className="attraction-detail-image"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div
                className="attraction-detail-image-fallback"
                role="img"
                aria-label={`${attraction.name || "Attraction"} image unavailable`}
              >
                <span className="fallback-icon">🏞️</span>
                <span className="fallback-title">
                  {attraction.name || "Attraction"}
                </span>
                <span className="fallback-subtitle">
                  Image currently unavailable
                </span>
              </div>
            )}

            <button
              type="button"
              className={`attraction-wishlist-button ${
                isWishlisted ? "active" : ""
              }`}
              onClick={handleWishlist}
              disabled={wishlistLoading}
              aria-label={
                isWishlisted ? "Remove from wishlist" : "Add to wishlist"
              }
              aria-pressed={isWishlisted}
              title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            >
              {isWishlisted ? "♥" : "♡"}
            </button>
          </div>

          {wishlistError && (
            <p className="attraction-wishlist-error" role="alert">
              {wishlistError}
            </p>
          )}

          <div className="attraction-detail-content">
            {attraction.category && (
              <span className="attraction-category">
                {attraction.category}
              </span>
            )}

            <h1>{attraction.name}</h1>

            {rating !== null && rating !== undefined && (
              <div className="attraction-rating">
                <span>★</span> {rating}
              </div>
            )}

            <p className="attraction-description">
              {attraction.description ||
                "Discover this wonderful attraction during your journey."}
            </p>

            <h2 className="attraction-section-title">
              About this place
            </h2>

            <div className="attraction-information">
              <div>
                <span>Entry fee</span>
                <strong>{formatPrice(price, currency)}</strong>
              </div>

              <div>
                <span>Visit duration</span>
                <strong>{duration || "Not available"}</strong>
              </div>

              <div>
                <span>Address</span>
                <strong>{address || "Not available"}</strong>
              </div>

              <div>
                <span>Opening hours</span>
                <strong>{openingHours || "Not available"}</strong>
              </div>
            </div>

            {ticketInfo && (
              <div className="attraction-ticket-info">
                <h3>Ticket information</h3>
                <p>{ticketInfo}</p>
              </div>
            )}

            {attraction.latitude != null &&
              attraction.longitude != null && (
                <div className="attraction-coordinates">
                  <strong>Location coordinates</strong>
                  <p>
                    {attraction.latitude}, {attraction.longitude}
                  </p>
                </div>
              )}
          </div>
        </section>

        {/* RIGHT COLUMN - BOOKING CARD */}
        <aside className="attraction-booking">
          <div className="attraction-booking-heading">
            <span>PLAN YOUR VISIT</span>
            <h2>Book Your Visit</h2>
            <p>Choose your date and tickets to get started.</p>
          </div>

          <div className="attraction-booking-price">
            <strong>{formatPrice(price, currency)}</strong>
            <span>/ person</span>
          </div>

          <div className="attraction-booking-field">
            <label htmlFor="visitDate">Visit date</label>
            <input
              id="visitDate"
              type="date"
              min={minDate}
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
            />
          </div>

          <div className="attraction-booking-field">
            <label htmlFor="ticketQuantity">Number of tickets</label>
            <select
              id="ticketQuantity"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((number) => (
                <option key={number} value={number}>
                  {number} {number === 1 ? "Ticket" : "Tickets"}
                </option>
              ))}
            </select>
          </div>

          <div className="attraction-booking-total">
            <span>Total price</span>
            <strong>
              {formatPrice(Number(price) * Number(quantity), currency)}
            </strong>
          </div>

          <button
            type="button"
            className="attraction-add-cart-button"
            onClick={handleAddToCart}
            disabled={adding}
          >
            {adding ? "Adding..." : "Add to Cart"}
          </button>

          {message && (
            <p className="attraction-cart-message" role="status">
              {message}
            </p>
          )}

          {message === "Added to cart successfully!" && (
            <button
              type="button"
              className="attraction-view-cart-button"
              onClick={() => navigate("/cart")}
            >
              View Cart
            </button>
          )}

          <div className="attraction-booking-note">
            <span>✓</span>
            Add your tickets to the cart and complete your booking at checkout.
          </div>
        </aside>
      </div>
    </main>
  );
}
