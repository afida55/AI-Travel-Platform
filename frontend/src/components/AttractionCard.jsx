
import { useEffect, useState, useContext } from "react";
import { Link } from "react-router-dom";
import { API, authStore } from "../services/api.js";
import { AuthContext } from "../context/AuthContext.jsx";
import "./AttractionCard.css";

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

  const amount = Number(value);

  if (!Number.isNaN(amount)) {
    if (amount === 0) return "Free";

    const formattedAmount = amount.toLocaleString(undefined, {
      maximumFractionDigits: 2,
    });

    return `${currency === "CNY" ? "¥" : currency + " "}${formattedAmount}`;
  }

  return value;
}

function getSavedAttractionIds(response) {
  const items = Array.isArray(response)
    ? response
    : response?.data || [];

  if (!Array.isArray(items)) return [];

  return items
    .filter((item) => item?.itemType === "ATTRACTION")
    .map((item) => String(item.itemId))
    .filter((id) => id !== "undefined" && id !== "null");
}

export default function AttractionCard({ attraction, destinationName }) {
  const { requireAuth } = useContext(AuthContext);

  const [imageFailed, setImageFailed] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const attractionId = attraction?.id;

  const image = getField(
    attraction,
    "img",
    "imageUrl",
    "image",
    "coverImage",
    "image_url",
    "photo"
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

  const duration = getField(
    attraction,
    "visitingDuration",
    "visiting_duration",
    "visitingTime",
    "visitDuration",
    "visit_duration",
    "duration"
  );

  const rating = getField(attraction, "rating");
  const category = getField(attraction, "category") || "Attraction";

  const address = getField(
    attraction,
    "address",
    "location",
    "destinationName",
    "destination_name"
  );

  // Check whether this attraction is already in Wishlist.
  useEffect(() => {
    let cancelled = false;

    async function checkSaved() {
      const token = authStore.get("token", null);

      if (!token || !attractionId) {
        setIsSaved(false);
        return;
      }

      try {
        const response = await API.wishlist();
        const savedIds = getSavedAttractionIds(response);

        if (!cancelled) {
          setIsSaved(savedIds.includes(String(attractionId)));
        }
      } catch (error) {
        console.error("Unable to load attraction Wishlist:", error);
      }
    }

    checkSaved();

    return () => {
      cancelled = true;
    };
  }, [attractionId]);

  // Add or remove attraction from Wishlist.
  async function handleHeartClick(event) {
    event.preventDefault();
    event.stopPropagation();

    if (saving) return;

    // Show login popup for guests.
    if (!requireAuth()) return;

    if (!attractionId) return;

    setSaving(true);

    try {
      if (isSaved) {
        await API.removeAttractionWishlist(attractionId);
        setIsSaved(false);
      } else {
        await API.addAttractionWishlist(attractionId);
        setIsSaved(true);
      }

      window.dispatchEvent(new Event("wishlist-updated"));
    } catch (error) {
      console.error("Unable to update attraction Wishlist:", error);
      window.alert(error.message || "Unable to update Wishlist.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="attraction-card">
      <div className="attraction-card-image-wrapper">
        <Link
          className="attraction-card-image-link"
          to={`/attraction/${attractionId}`}
        >
          {image && !imageFailed ? (
            <img
              src={image}
              alt={attraction.name || "Attraction"}
              className="attraction-card-image"
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="attraction-card-placeholder">
              <span>
                {attraction.name || "Explore this attraction"}
              </span>
            </div>
          )}

          {image && !imageFailed && (
            <div className="attraction-card-overlay" />
          )}

          <span className="attraction-city-pill">
            {destinationName || "China"}
          </span>

          <div className="attraction-card-heading">
            <h3>
              {attraction.name || attraction.title || "Explore this attraction"}
            </h3>

            <p className="attraction-card-category">
              {category}
              {duration ? ` · ${duration}` : ""}
            </p>

            <div className="attraction-card-info">
              <div className="attraction-rating">
                <span>★</span>
                {rating != null ? rating : "Not rated"}
              </div>

              <div className="attraction-price">
                <strong>{formatPrice(price, currency)}</strong>
                <span>/ person</span>
              </div>
            </div>

            <div className="attraction-heading-divider" />
          </div>
        </Link>

        <button
          type="button"
          className={`attraction-heart ${isSaved ? "saved" : ""}`}
          onClick={handleHeartClick}
          disabled={saving}
          aria-label={
            isSaved ? "Remove from Wishlist" : "Add to Wishlist"
          }
          aria-pressed={isSaved}
          title={
            isSaved ? "Remove from Wishlist" : "Add to Wishlist"
          }
        >
          {isSaved ? "♥" : "♡"}
        </button>
      </div>

      <div className="attraction-card-content">
        <div className="attraction-card-location">
          <span>⌖</span>
          <span>{address || destinationName || "China"}</span>
        </div>

        <Link
          className="attraction-card-action"
          to={`/attraction/${attractionId}`}
        >
          <span>Explore attraction</span>
          <span>↗</span>
        </Link>
      </div>
    </article>
  );
}
