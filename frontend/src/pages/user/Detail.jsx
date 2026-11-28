import { useContext, useState, useEffect } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";

import { useParams, Link } from "react-router-dom";
import { API, store } from "../../services/api.js";
import { useCart } from "../../hooks/useCart.js";
import { plural } from "../../utils/format.js";
import { useWishlist } from "../../hooks/useWishlist.js";
import { useAuth } from "../../hooks/useAuth.js";
import "./Detail.css";

export default function Detail() {
  const { id } = useParams();
  const { cart, setCart } = useCart();
  const { wishlist, setWishlist } = useWishlist();
  const trip = store.get("trip", {});
  const { user } = useAuth();
  const { requireAuth } = useContext(AuthContext);

  const [p, setP] = useState(null);
  const [date, setDate] = useState(trip.ci || "");
  const [qty, setQty] = useState(+trip.tv || 1);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setP(null);
    setMsg("");

    API.package(id)
      .then((data) => {
        if (!active) return;

        if (data) {
          setP(data);
        } else {
          setMsg("Trip not found.");
        }
      })
      .catch((error) => {
        if (active) {
          setMsg(error.message || "Unable to load trip details.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const isSaved = wishlist.some(
    (item) => Number(item.id ?? item.packageId) === Number(p?.id)
  );

  const handleWishlist = async () => {
    if (!user || !p || wishlistLoading) return;

    setWishlistLoading(true);

    try {
      if (isSaved) {
        await API.removeWishlist(p.id);

        setWishlist((items) =>
          items.filter(
            (item) => Number(item.id ?? item.packageId) !== Number(p.id)
          )
        );

        setMsg("Removed from wishlist.");
      } else {
        await API.addWishlist(p.id);

        setWishlist((items) =>
          items.some(
            (item) => Number(item.id ?? item.packageId) === Number(p.id)
          )
            ? items
            : [...items, { id: p.id }]
        );

        setMsg("Added to wishlist successfully!");
      }
    } catch (error) {
      setMsg(error.message || "Unable to update wishlist.");
    } finally {
      setWishlistLoading(false);
    }
  };

  const add = () => {
    if (!requireAuth()) return;
    setMsg("");

    if (!date) {
      setMsg("Please choose your travel date.");
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const selectedDate = new Date(`${date}T00:00:00`);

    if (selectedDate < today) {
      setMsg("Please choose today or a future date.");
      return;
    }

    const travelers = Math.floor(Number(qty));

    if (!Number.isFinite(travelers) || travelers < 1 || travelers > 10) {
      setMsg("Choose between 1 and 10 travelers.");
      return;
    }

    setCart([
      ...cart,
      {
        id: p.id,
        date,
        qty: travelers,
      },
    ]);

    setMsg("Trip added to your cart successfully!");
  };

  if (loading) {
    return <div className="detail-status">Loading trip details...</div>;
  }

  if (!p) {
    return (
      <div className="detail-status detail-error">
        <h2>Trip unavailable</h2>
        <p>{msg || "We couldn't find this trip."}</p>
      </div>
    );
  }

  const heroStyle = p.img
    ? { backgroundImage: `url("${p.img}")` }
    : {
        background: `linear-gradient(135deg, hsl(${p.hue || 145} 40% 55%), hsl(${((p.hue || 145) + 35) % 360} 40% 25%))`,
      };

  const attractions = p.attractions || [];
  const itinerary = p.itinerary || [];
  const inclusions = p.inclusions || [];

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

  const discountPercentage = Math.min(
    100,
    Math.max(0, Number(p.discountPercentage) || 0)
  );

  const packagePrice = Math.round(
    originalPrice * (1 - discountPercentage / 100)
  );

  const travelers = Math.max(1, Number(qty) || 1);
  const total = packagePrice * travelers;

  const includedItems = inclusions.filter((item) => item.included);
  const excludedItems = inclusions.filter((item) => !item.included);

  const sortedAttractions = attractions.slice().sort(
    (a, b) =>
      (a.dayNumber || 0) - (b.dayNumber || 0) ||
      (a.displayOrder || 0) - (b.displayOrder || 0)
  );

  return (
    <div className="detail-page">

      {/* 1. FULL-WIDTH HERO */}
      <section className="detail-hero" style={heroStyle}>
        <div className="detail-hero-overlay">
          <span className="detail-location">{p.city}</span>
          <h1>{p.title}</h1>
          <p>
            {plural(p.days, "day")} <span>·</span> Rated {p.rating} / 5
          </p>
        </div>
      </section>

      <div className="detail-container">

        {/* 2. COMPACT FULL-WIDTH TRIP OVERVIEW */}
        <section className="detail-panel detail-overview">
          <div className="overview-heading">
            <div>
              <span className="detail-eyebrow">YOUR NEXT ADVENTURE</span>
              <h2>Discover this experience</h2>
            </div>
          </div>

          <p className="detail-description">
            {p.desc ||
              "Discover a memorable travel experience with Wanderly."}
          </p>

          {p.tags?.length > 0 && (
            <div className="detail-overview-tags">
              <div className="detail-tags">
                {p.tags.map((tag, index) => (
                  <span className="detail-tag" key={`${tag}-${index}`}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="detail-info">
            <div className="detail-info-item">
              <span className="detail-info-icon">◷</span>
              <div>
                <strong>Duration</strong>
                <p>{plural(p.days, "day")}</p>
              </div>
            </div>

            <div className="detail-info-item">
              <span className="detail-info-icon">⌖</span>
              <div>
                <strong>Destination</strong>
                <p>{p.city}</p>
              </div>
            </div>

            <div className="detail-info-item">
              <span className="detail-info-icon">☆</span>
              <div>
                <strong>Guest rating</strong>
                <p>{p.rating} / 5</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. ITINERARY LEFT + BOOKING RIGHT */}
        <div className="detail-main-grid">

          {/* DAY-BY-DAY ITINERARY */}
          <section className="detail-panel detail-itinerary">
            <span className="detail-eyebrow">YOUR JOURNEY</span>
            <h2>Day-by-day itinerary</h2>
            <p className="detail-description">
              Explore what your travel experience looks like each day.
            </p>

            {itinerary.length > 0 ? (
              <div className="package-itinerary">
                {itinerary.map((day, index) => (
                  <article
                    className="package-day"
                    key={day.id ?? `${day.dayNumber}-${index}`}
                  >
                    <div className="package-day-number">
                      Day {day.dayNumber}
                    </div>

                    <div className="package-day-content">
                      <h3>{day.title}</h3>

                      {day.description && <p>{day.description}</p>}

                      {attractions
                        .filter(
                          (attraction) =>
                            attraction.dayNumber === day.dayNumber
                        )
                        .sort(
                          (a, b) =>
                            (a.displayOrder || 0) -
                            (b.displayOrder || 0)
                        )
                        .map((attraction, attractionIndex) => (
                          <div
                            className="package-day-attraction"
                            key={attraction.id ?? attractionIndex}
                          >
                            <span>📍</span>
                            <div>
                              <strong>{attraction.name}</strong>
                              {attraction.category && (
                                <small>{attraction.category}</small>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="detail-empty">
                The daily itinerary will be available soon.
              </p>
            )}
          </section>

          {/* BOOKING CART */}
          <aside className="detail-panel detail-booking">
            <span className="detail-booking-label">PLAN YOUR JOURNEY</span>

            <div className="detail-price">
              {discountPercentage > 0 && (
                <>
                  <span className="detail-original-price">
                    ¥{originalPrice.toLocaleString("en-US")}
                  </span>
                  <span className="detail-discount-badge">
                    {discountPercentage}% OFF
                  </span>
                </>
              )}

              <strong>¥{packagePrice.toLocaleString("en-US")}</strong>
              <span>/ person</span>
            </div>

            <div className="detail-divider" />

            <label className="detail-field">
              Travel date
              <input
                type="date"
                value={date}
                min={new Date().toLocaleDateString("en-CA")}
                onChange={(e) => {
                  setDate(e.target.value);
                  setMsg("");
                }}
              />
            </label>

            <label className="detail-field">
              Number of travelers
              <input
                type="number"
                min="1"
                max="10"
                value={qty}
                onChange={(e) => {
                  setQty(e.target.value);
                  setMsg("");
                }}
              />
            </label>

            <div className="detail-total">
              <span>Estimated total</span>
              <strong>¥{total.toLocaleString("en-US")}</strong>
            </div>

            <button className="detail-add-button" onClick={add}>
              Add to cart <span>→</span>
            </button>

            <button
              type="button"
              className={`detail-wishlist-button ${isSaved ? "saved" : ""}`}
              onClick={handleWishlist}
              disabled={!user || wishlistLoading}
              title={!user ? "Please sign in to use your wishlist" : ""}
            >
              {wishlistLoading
                ? "Please wait..."
                : isSaved
                  ? "♥ Remove from Wishlist"
                  : "♡ Add to Wishlist"}
            </button>

            {!user && (
              <p className="detail-login-note">
                Sign in to save this package to your wishlist.
              </p>
            )}

            {msg && (
              <p
                className={`detail-message ${
                  msg.includes("successfully") || msg.includes("Removed")
                    ? "success"
                    : "error"
                }`}
                role="status"
              >
                {msg}
              </p>
            )}

            <p className="deta il-booking-note">
              Choose your travel date and travelers before adding this trip.
            </p>
          </aside>
        </div>

        {/* 4. PLACES LEFT + INCLUDED/EXCLUDED RIGHT */}
        <div className="detail-bottom-grid">

          {/* PLACES TO EXPLORE */}
          <section className="detail-panel detail-attractions">
            <span className="detail-eyebrow">PLACES TO EXPLORE</span>
            <h2>Explore the attractions</h2>
            <p className="detail-description">
              Discover the places included in your travel experience.
            </p>

            {sortedAttractions.length > 0 ? (
              <div className="package-attractions">
                {sortedAttractions.map((attraction, index) => (
                  <article
                    className="package-attraction-card"
                    key={attraction.id ?? index}
                  >
                    {attraction.img ? (
                      <img
                        src={attraction.img}
                        alt={attraction.name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="package-attraction-placeholder">
                        <span>✦</span>
                      </div>
                    )}

                    <div className="package-attraction-content">
                      <span className="package-attraction-day">
                        Day {attraction.dayNumber}
                      </span>

                      <h3>{attraction.name}</h3>

                      {attraction.category && (
                        <span className="package-attraction-category">
                          {attraction.category}
                        </span>
                      )}

                      {attraction.description && (
                        <p>{attraction.description}</p>
                      )}

                      <Link
                        to={`/attraction/${attraction.attractionId}`}
                        className="package-explore-button"
                      >
                        Explore attraction <span>→</span>
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="detail-empty">
                Attractions for this package will be available soon.
              </p>
            )}
          </section>

          {/* WHAT'S INCLUDED AND EXCLUDED */}
          <section className="detail-panel detail-inclusions">

            <div className="detail-inclusion-section">
              <span className="detail-eyebrow">YOUR PACKAGE BENEFITS</span>
              <h2>What's included</h2>
              <p className="detail-description">
                Here are the services and benefits covered in your package.
              </p>

              {includedItems.length > 0 ? (
                <div className="package-inclusion-list">
                  {includedItems.map((item, index) => (
                    <div
                      className="package-inclusion-item"
                      key={item.id ?? index}
                    >
                      <span className="package-inclusion-check">✓</span>
                      <div>
                        <strong>
                          {item.itemName?.toLowerCase().includes("attraction") &&
                          item.itemName?.toLowerCase().includes("ticket")
                            ? "Total attraction admission fees"
                            : item.itemName}
                        </strong>

                        {item.description && <p>{item.description}</p>}
                        {item.itemType && <small>{item.itemType}</small>}

                        {item.price != null && (
                          <span className="package-inclusion-price">
                            ¥{Number(item.price).toLocaleString("en-US")}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="detail-empty">
                  No included services have been listed for this package.
                </p>
              )}
            </div>

            <div className="detail-inclusion-section detail-excluded-section">
              <span className="detail-eyebrow">KNOW BEFORE YOU GO</span>
              <h2>What's not included</h2>
              <p className="detail-description">
                Please review these items before planning your trip.
              </p>

              {excludedItems.length > 0 ? (
                <div className="package-inclusion-list">
                  {excludedItems.map((item, index) => (
                    <div
                      className="package-inclusion-item"
                      key={item.id ?? index}
                    >
                      <span className="package-inclusion-cross">✕</span>
                      <div>
                        <strong>{item.itemName}</strong>
                        {item.description && <p>{item.description}</p>}
                        {item.itemType && <small>{item.itemType}</small>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="detail-empty">
                  No exclusions have been listed for this package.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* FALLBACK */}
        {attractions.length === 0 &&
          itinerary.length === 0 &&
          inclusions.length === 0 && (
            <section className="detail-panel detail-fallback">
              <h2>More details coming soon</h2>
              <p className="detail-description">
                Additional itinerary and package information will be
                available soon.
              </p>
            </section>
          )}
      </div>
    </div>
  );
}
