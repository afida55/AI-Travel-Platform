
import "./Card.css";
import { Link } from "react-router-dom";
import { useEffect, useState, useContext } from "react";
import { plural } from "../utils/format.js";
import { API } from "../services/api.js";
import { useAuth } from "../hooks/useAuth.js";
import { useWishlist } from "../hooks/useWishlist.js";
import { AuthContext } from "../context/AuthContext.jsx";

export default function Card({ p }) {
  const { user } = useAuth();
  const { requireAuth } = useContext(AuthContext);
  const { wishlist, setWishlist } = useWishlist();

  const [loading, setLoading] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  // Support different image field names from the backend.
  const image =
    p.img ||
    p.imageUrl ||
    p.image ||
    p.coverImage ||
    p.image_url ||
    p.cover_image ||
    "";

  useEffect(() => {
    setImageFailed(false);
  }, [p.id, image]);

  const saved = wishlist.some(
    (item) => Number(item.id ?? item.packageId) === Number(p.id)
  );

  const hue = Number(p.hue) || 145;

  const fallbackBackground = `linear-gradient(
    160deg,
    hsl(${hue} 45% 62%),
    hsl(${(hue + 40) % 360} 40% 30%)
  )`;

  const bg =
    image && !imageFailed
      ? {
          backgroundImage: `url("${image}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : {
          background: fallbackBackground,
        };

  // Calculate original price from included services.
  const inclusions = Array.isArray(p.inclusions)
    ? p.inclusions
    : [];

  const includedServices = inclusions.filter(
    (item) => item.included && item.price != null
  );

  const originalPrice =
    includedServices.length > 0
      ? includedServices.reduce(
          (sum, item) => sum + Number(item.price),
          0
        )
      : Number(p.price || 0);

  // Apply this package's individual discount.
  const discountPercentage = Math.min(
    100,
    Math.max(0, Number(p.discountPercentage) || 0)
  );

  const discountedPrice = Math.round(
    originalPrice * (1 - discountPercentage / 100)
  );

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (loading) return;

    // Guests see the login popup.
    if (!requireAuth()) return;

    setLoading(true);

    try {
      if (saved) {
        await API.removeWishlist(p.id);

        setWishlist((items) =>
          items.filter(
            (item) =>
              Number(item.id ?? item.packageId) !== Number(p.id)
          )
        );
      } else {
        await API.addWishlist(p.id);

        setWishlist((items) => {
          const exists = items.some(
            (item) =>
              Number(item.id ?? item.packageId) === Number(p.id)
          );

          return exists ? items : [...items, { id: p.id }];
        });
      }
    } catch (error) {
      console.error("Wishlist error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Link
      className="dc"
      to={`/p/${p.id}`}
      style={bg}
    >
      {/* Detect broken image URLs */}
      {image && !imageFailed && (
        <img
          src={image}
          alt=""
          aria-hidden="true"
          style={{ display: "none" }}
          onError={() => {
            console.error("Package image failed:", p.id, image);
            setImageFailed(true);
          }}
        />
      )}

      <span className="pill">{p.city}</span>

      {discountPercentage > 0 && (
        <span className="card-discount-badge">
          {discountPercentage}% OFF
        </span>
      )}

      <button
        type="button"
        className={`card-wishlist ${saved ? "saved" : ""}`}
        onClick={handleWishlist}
        disabled={loading}
        aria-label={
          saved ? "Remove from wishlist" : "Add to wishlist"
        }
        title={
          !user
            ? "Log in to save"
            : saved
              ? "Remove from wishlist"
              : "Add to wishlist"
        }
      >
        {saved ? "♥" : "♡"}
      </button>

      <div className="ov">
        <h3>{p.title}</h3>

        <p>
          {p.type}, {plural(p.days, "day")}
        </p>

        <p>Rated {p.rating}</p>

        <div className="card-price">
          {discountPercentage > 0 && (
            <span className="card-original-price">
              ¥{originalPrice.toLocaleString("en-US")}
            </span>
          )}

          <strong>
            ¥{discountedPrice.toLocaleString("en-US")}
          </strong>

          <span>/ person</span>
        </div>
      </div>
    </Link>
  );
}
