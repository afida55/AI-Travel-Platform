
import { useCallback, useEffect, useState } from "react";
import {
  Heart,
  MapPin,
  CalendarDays,
  Star,
  ShoppingCart,
  ArrowRight,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { API } from "../../services/api.js";
import { useCart } from "../../hooks/useCart.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useWishlist } from "../../hooks/useWishlist.js";
import "./Wishlist.css";

function formatPrice(value, currency = "CNY") {
  if (value === null || value === undefined || value === "") {
    return "Not available";
  }

  const amount = Number(value);

  if (Number.isNaN(amount)) return value;
  if (amount === 0) return "Free";

  return `${currency === "CNY" ? "¥" : currency + " "}${amount.toLocaleString(
    undefined,
    { maximumFractionDigits: 2 }
  )}`;
}

function getItemType(item) {
  return String(item.itemType || "PACKAGE").toUpperCase();
}

function getItemId(item) {
  return item.itemId ?? item.packageId ?? item.id;
}

function getToday() {
  const now = new Date();

  return new Date(
    now.getTime() - now.getTimezoneOffset() * 60000
  )
    .toISOString()
    .slice(0, 10);
}

export default function Wishlist() {
  const { user } = useAuth();
  const { cart, setCart } = useCart();
  const { wishlist, setWishlist } = useWishlist();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [travelDates, setTravelDates] = useState({});
  const [cartMessages, setCartMessages] = useState({});
  const [removeErrors, setRemoveErrors] = useState({});
  const [removingIds, setRemovingIds] = useState([]);

  // Load wishlist and complete package information.
  const loadWishlist = useCallback(async () => {
    setLoading(true);
    setError("");

    if (!user) {
      setWishlist([]);
      setLoading(false);
      return;
    }

    try {
      const data = await API.wishlist();
      const savedItems = Array.isArray(data) ? data : [];

      const completeItems = await Promise.all(
        savedItems.map(async (item) => {
          if (getItemType(item) === "ATTRACTION") {
            return item;
          }

          try {
            const packageDetails = await API.package(getItemId(item));

            return packageDetails
              ? { ...item, ...packageDetails }
              : item;
          } catch (err) {
            console.error(
              "Unable to load package details:",
              getItemId(item),
              err
            );

            return item;
          }
        })
      );

      setWishlist(completeItems);
    } catch (err) {
      console.error("Unable to load Wishlist:", err);
      setError("Unable to load your wishlist. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [user, setWishlist]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  // Remove an item from wishlist.
  const removeFromWishlist = async (item) => {
    const id = getItemId(item);
    const itemType = getItemType(item);
    const normalizedId = `${itemType}-${id}`;

    if (removingIds.includes(normalizedId)) return;

    setRemoveErrors((errors) => ({
      ...errors,
      [normalizedId]: "",
    }));

    setRemovingIds((ids) => [...ids, normalizedId]);

    try {
      if (itemType === "ATTRACTION") {
        await API.removeAttractionWishlist(id);
      } else {
        await API.removeWishlist(id);
      }

      setWishlist((items) =>
        items.filter(
          (savedItem) =>
            !(
              getItemType(savedItem) === itemType &&
              String(getItemId(savedItem)) === String(id)
            )
        )
      );

      window.dispatchEvent(new Event("wishlist-updated"));
    } catch (err) {
      console.error("Unable to remove Wishlist item:", err);

      setRemoveErrors((errors) => ({
        ...errors,
        [normalizedId]:
          err.message || "Unable to remove this item. Please try again.",
      }));
    } finally {
      setRemovingIds((ids) =>
        ids.filter((itemId) => itemId !== normalizedId)
      );
    }
  };

  // Add either a package or attraction to cart.
  const handleAddToCart = (item) => {
    const id = getItemId(item);
    const itemType = getItemType(item);
    const normalizedId = `${itemType}-${id}`;
    const date = travelDates[normalizedId] || "";
    const today = getToday();

    if (!date) {
      setCartMessages((messages) => ({
        ...messages,
        [normalizedId]: `Choose a ${
          itemType === "ATTRACTION" ? "visit" : "travel"
        } date before adding this item.`,
      }));

      return;
    }

    if (date < today) {
      setCartMessages((messages) => ({
        ...messages,
        [normalizedId]: "Choose today or a future date.",
      }));

      return;
    }

    const existingIndex = cart.findIndex(
      (cartItem) =>
        String(cartItem.id) === String(id) &&
        String(cartItem.type || "PACKAGE").toUpperCase() === itemType &&
        cartItem.date === date
    );

    if (existingIndex === -1) {
      setCart([
        ...cart,
        {
          type: itemType,
          id: Number(id),
          date,
          qty: 1,
        },
      ]);

      setCartMessages((messages) => ({
        ...messages,
        [normalizedId]: "Added to your cart successfully.",
      }));

      return;
    }

    const currentQty = Number(cart[existingIndex].qty) || 1;

    if (currentQty >= 10) {
      setCartMessages((messages) => ({
        ...messages,
        [normalizedId]: "Maximum quantity of 10 reached.",
      }));

      return;
    }

    setCart(
      cart.map((cartItem, index) =>
        index === existingIndex
          ? { ...cartItem, qty: currentQty + 1 }
          : cartItem
      )
    );

    setCartMessages((messages) => ({
      ...messages,
      [normalizedId]: "Cart quantity increased.",
    }));
  };

  // Logged-out view.
  if (!user) {
    return (
      <section className="wishlist-page">
        <div className="wishlist-empty">
          <div className="wishlist-empty-icon">
            <Heart size={30} />
          </div>

          <h1>Your wishlist</h1>

          <p>
            Log in to save your favorite destinations and
            travel packages.
          </p>

          <Link to="/login" className="wishlist-primary-button">
            Log in <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="wishlist-page">
      <div className="wishlist-container">

        {/* Header */}
        <div className="wishlist-header">
          <div>
            <span className="wishlist-eyebrow">
              SAVED FOR LATER
            </span>

            <h1>My Wishlist</h1>

            <p>
              Keep the destinations and experiences you
              want to explore next.
            </p>
          </div>

          {!loading && wishlist.length > 0 && (
            <div className="wishlist-count">
              <Heart size={17} />

              <span>
                {wishlist.length}{" "}
                {wishlist.length === 1
                  ? "saved item"
                  : "saved items"}
              </span>
            </div>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="wishlist-loading">
            <div className="wishlist-spinner"></div>
            <p>Loading your wishlist...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="wishlist-error">
            <Heart size={20} />
            <span>{error}</span>

            <button type="button" onClick={loadWishlist}>
              Try again
            </button>
          </div>
        )}

        {/* Empty wishlist */}
        {!loading && !error && wishlist.length === 0 && (
          <div className="wishlist-empty-card">
            <div className="wishlist-empty-icon">
              <Heart size={30} />
            </div>

            <h2>Your wishlist is empty</h2>

            <p>
              Start exploring destinations and save the
              trips and attractions that catch your eye.
            </p>

            <Link
              to="/packages"
              className="wishlist-primary-button"
            >
              Explore destinations <ArrowRight size={17} />
            </Link>
          </div>
        )}

        {/* Wishlist items */}
        {!loading && !error && wishlist.length > 0 && (
          <div className="wishlist-grid">
            {wishlist.map((item) => {
              const id = getItemId(item);
              const itemType = getItemType(item);
              const isAttraction = itemType === "ATTRACTION";
              const normalizedId = `${itemType}-${id}`;

              const title =
                item.title ||
                item.name ||
                (isAttraction ? "Attraction" : "Travel package");

              const city =
                item.city || item.destination || "Destination";

              const type = isAttraction
                ? item.category || "Attraction"
                : item.type || "Travel experience";

              const days = item.days || 0;
              const duration = item.duration || "";
              const rating = item.rating ?? 0;
              const image = item.img || item.imageUrl || item.image;

              const today = getToday();

              // Calculate original package price from included services.
              const includedServices = Array.isArray(item.inclusions)
                ? item.inclusions.filter(
                    (service) =>
                      service.included && service.price != null
                  )
                : [];

              const originalPrice =
                !isAttraction && includedServices.length > 0
                  ? includedServices.reduce(
                      (sum, service) =>
                        sum + Number(service.price),
                      0
                    )
                  : Number(item.price || 0);

              // Calculate discount.
              const discountPercentage = isAttraction
                ? 0
                : Math.min(
                    100,
                    Math.max(
                      0,
                      Number(item.discountPercentage) || 0
                    )
                  );

              const discountedPrice = Math.round(
                originalPrice * (1 - discountPercentage / 100)
              );

              const displayPrice = isAttraction
                ? originalPrice
                : discountedPrice;

              const currency = item.currency || "CNY";

              const isRemoving =
                removingIds.includes(normalizedId);

              const detailLink = isAttraction
                ? `/attraction/${id}`
                : `/p/${id}`;

              return (
                <article
                  className="wishlist-card"
                  key={normalizedId}
                >
                  {/* Image */}
                  <div className="wishlist-card-image">
                    {image ? (
                      <img src={image} alt={title} />
                    ) : (
                      <div
                        className="wishlist-image-fallback"
                        style={{
                          "--wishlist-hue":
                            (Number(id) * 47) % 360,
                        }}
                      >
                        <MapPin size={38} />
                      </div>
                    )}

                    <button
                      type="button"
                      className="wishlist-remove"
                      aria-label={`Remove ${title} from wishlist`}
                      title="Remove from wishlist"
                      disabled={isRemoving}
                      onClick={() => removeFromWishlist(item)}
                    >
                      <Heart size={18} fill="currentColor" />
                    </button>

                    <span className="wishlist-type">
                      {type}
                    </span>

                    {!isAttraction && discountPercentage > 0 && (
                      <span className="wishlist-image-discount">
                        {discountPercentage}% OFF
                      </span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="wishlist-card-content">
                    <div className="wishlist-location">
                      <MapPin size={14} />
                      <span>{city}</span>
                    </div>

                    <h2>
                      <Link to={detailLink}>{title}</Link>
                    </h2>

                    <div className="wishlist-meta">
                      {isAttraction ? (
                        <span>
                          <MapPin size={15} />
                          {duration || "Attraction"}
                        </span>
                      ) : (
                        <span>
                          <CalendarDays size={15} />
                          {days || 1}{" "}
                          {(days || 1) === 1 ? "day" : "days"}
                        </span>
                      )}

                      <span>
                        <Star size={15} fill="currentColor" />
                        {Number(rating).toFixed(1)}
                      </span>
                    </div>

                    {isAttraction && item.address && (
                      <p className="wishlist-location">
                        {item.address}
                      </p>
                    )}

                    {/* Travel date */}
                    <label className="wishlist-travel-date">
                      {isAttraction ? "Visit date" : "Travel date"}

                      <input
                        type="date"
                        value={travelDates[normalizedId] || ""}
                        min={today}
                        onChange={(event) => {
                          const date = event.target.value;

                          setTravelDates((dates) => ({
                            ...dates,
                            [normalizedId]: date,
                          }));

                          setCartMessages((messages) => ({
                            ...messages,
                            [normalizedId]: "",
                          }));
                        }}
                        required
                      />
                    </label>

                    {/* Price and actions */}
                    <div className="wishlist-card-bottom">
                      <div className="wishlist-price">
                        <small>
                          {isAttraction
                            ? "Entry fee"
                            : "Price / person"}
                        </small>

                        {!isAttraction &&
                          discountPercentage > 0 && (
                            <>
                              <span className="wishlist-original-price">
                                {formatPrice(
                                  originalPrice,
                                  currency
                                )}
                              </span>

                              <span className="wishlist-discount-badge">
                                {discountPercentage}% OFF
                              </span>
                            </>
                          )}

                        <strong>
                          {formatPrice(displayPrice, currency)}
                        </strong>
                      </div>

                      <div className="wishlist-actions">
                        <Link
                          to={detailLink}
                          className="wishlist-cart-button"
                        >
                          Explore <ArrowRight size={16} />
                        </Link>

                        <button
                          type="button"
                          className="wishlist-cart-button"
                          onClick={() => handleAddToCart(item)}
                        >
                          <ShoppingCart size={16} />
                          Add to cart
                        </button>
                      </div>
                    </div>

                    {/* Cart message */}
                    {cartMessages[normalizedId] && (
                      <p
                        className="wishlist-cart-message"
                        role="status"
                      >
                        {cartMessages[normalizedId]}
                      </p>
                    )}

                    {/* Remove error */}
                    {removeErrors[normalizedId] && (
                      <p
                        className="wishlist-cart-message"
                        role="alert"
                      >
                        {removeErrors[normalizedId]}
                      </p>
                    )}

                    {/* Remove button */}
                    <button
                      type="button"
                      className="wishlist-delete-button"
                      disabled={isRemoving}
                      onClick={() => removeFromWishlist(item)}
                    >
                      <Trash2 size={14} />

                      {isRemoving
                        ? "Removing..."
                        : "Remove from wishlist"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
