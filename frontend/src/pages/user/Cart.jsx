
import { useContext, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { API } from "../../services/api.js";
import { useCart } from "../../hooks/useCart.js";
import { plural } from "../../utils/format.js";
import "./Cart.css";

export default function Cart() {
  const { cart, setCart } = useCart();
  const { user, requireAuth } = useContext(AuthContext);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // Show the login popup immediately when a guest opens the cart.
  useEffect(() => {
    if (!user) {
      requireAuth();
    }
  }, [user]);


useEffect(() => {
  let active = true;

  // Don't load cart details for guests.
  if (!user) {
    setRows([]);
    setLoading(false);
    setErr("");

    return () => {
      active = false;
    };
  }

  // Handle an empty cart.
  if (!cart.length) {
    setRows([]);
    setLoading(false);
    setErr("");

    return () => {
      active = false;
    };
  }

  setLoading(true);
  setErr("");

  Promise.all(
    cart.map(async (item, index) => {
      const type = String(item.type || "PACKAGE").toUpperCase();

      const data =
        type === "ATTRACTION"
          ? await API.attraction(item.id)
          : await API.package(item.id);

      return {
        data,
        item,
        index,
        type,
      };
    })
  )
    .then((result) => {
      if (!active) return;

      const validRows = result.filter((row) => row.data);
      setRows(validRows);

      if (validRows.length !== result.length) {
        setErr("Some cart items could not be found.");
      }
    })
    .catch((e) => {
      if (active) {
        setErr(e.message || "Unable to load your cart.");
      }
    })
    .finally(() => {
      if (active) setLoading(false);
    });

  return () => {
    active = false;
  };
}, [cart, user]);


  const removeItem = (index) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const getOriginalPrice = (row) => {
    if (row.type === "ATTRACTION") {
      return Number(row.data.entryFee || 0);
    }

    const inclusions = row.data.inclusions || [];

    const includedServices = inclusions.filter(
      (item) => item.included && item.price != null
    );

    if (includedServices.length === 0) {
      return Number(row.data.price || 0);
    }

    return includedServices.reduce(
      (sum, item) => sum + Number(item.price),
      0
    );
  };

  const getDiscount = (row) => {
    if (row.type === "ATTRACTION") return 0;

    return Math.min(
      100,
      Math.max(0, Number(row.data.discountPercentage) || 0)
    );
  };

  const getPrice = (row) => {
    const originalPrice = getOriginalPrice(row);
    const discount = getDiscount(row);

    return Math.round(originalPrice * (1 - discount / 100));
  };

  const getTitle = (row) =>
    row.type === "ATTRACTION"
      ? row.data.name || row.data.title || "Attraction"
      : row.data.title || "Travel package";

  const getImage = (row) =>
    row.data.img ||
    row.data.imageUrl ||
    row.data.image ||
    row.data.coverImage ||
    row.data.image_url;

  const getLocation = (row) => {
    if (row.type === "ATTRACTION") {
      return (
        row.data.city ||
        row.data.destinationName ||
        row.data.destination?.name ||
        "Attraction"
      );
    }

    return row.data.city || "Travel package";
  };

  const getDetailsLink = (row) =>
    row.type === "ATTRACTION"
      ? `/attraction/${row.item.id}`
      : `/p/${row.item.id}`;

  const total = rows.reduce(
    (sum, row) =>
      sum + getPrice(row) * Number(row.item.qty || 1),
    0
  );

  const totalTravelers = rows.reduce(
    (sum, row) => sum + Number(row.item.qty || 1),
    0
  );

  if (loading) {
    return <div className="cart-status">Loading your cart...</div>;
  }

  return (
    <div className="cart-page">
      <section className="cart-header">
        <span className="cart-eyebrow">YOUR JOURNEY STARTS HERE</span>
        <h1>Your travel cart</h1>
        <p>Review your selected adventures before checkout.</p>
      </section>

      <div className="cart-container">
        {err && <p className="cart-error">{err}</p>}

        {rows.length === 0 ? (
          <div className="cart-empty">
            <div className="cart-empty-icon">✈</div>

            <h2>Your cart is waiting for an adventure</h2>

            <p>
              You haven't added any trips yet. Explore our destinations and
              find your next unforgettable experience.
            </p>

            <Link className="cart-primary-button" to="/destinations">
              Explore destinations <span>→</span>
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <section className="cart-items">
              <div className="cart-items-heading">
                <h2>Selected trips</h2>
                <span>
                  {rows.length} {plural(rows.length, "item")}
                </span>
              </div>

              {rows.map((row) => {
                const { data, item, index, type } = row;

                const title = getTitle(row);
                const image = getImage(row);
                const originalPrice = getOriginalPrice(row);
                const discount = getDiscount(row);
                const price = getPrice(row);
                const quantity = Number(item.qty || 1);
                const subtotal = price * quantity;
                const detailsLink = getDetailsLink(row);

                const hue = data.hue || 145;

                const imageStyle = image
                  ? {
                      backgroundImage: `url("${image}")`,
                    }
                  : {
                      background: `linear-gradient(135deg, hsl(${hue} 40% 55%), hsl(${(hue + 35) % 360} 40% 25%))`,
                    };

                return (
                  <article
                    className="cart-item"
                    key={`${type}-${item.id}-${index}`}
                  >
                    <Link
                      to={detailsLink}
                      className="cart-item-image"
                      style={imageStyle}
                      aria-label={`View ${title}`}
                    />

                    <div className="cart-item-details">
                      <span className="cart-item-city">
                        {getLocation(row)}
                      </span>

                      <Link to={detailsLink} className="cart-item-title">
                        {title}
                      </Link>

                      <p className="cart-item-meta">
                        {type === "PACKAGE"
                          ? `${plural(data.days || 1, "day")} · Rated ${data.rating || "N/A"}`
                          : "Individual attraction"}
                      </p>

                      <p className="cart-item-date">
                        <span>
                          {type === "ATTRACTION" ? "Visit date" : "Travel date"}
                        </span>
                        {item.date || "Not selected"}
                      </p>

                      <p className="cart-item-travelers">
                        {plural(
                          quantity,
                          type === "ATTRACTION" ? "ticket" : "traveler"
                        )}
                      </p>

                      <button
                        className="cart-remove"
                        type="button"
                        onClick={() => removeItem(index)}
                      >
                        Remove {type === "ATTRACTION" ? "attraction" : "trip"}
                      </button>
                    </div>

                    <div className="cart-item-price">
                      {discount > 0 && (
                        <>
                          <span className="cart-original-price">
                            ¥{originalPrice.toLocaleString("en-US")}
                          </span>
                          <span className="cart-discount-badge">
                            {discount}% OFF
                          </span>
                        </>
                      )}

                      <span>
                        ¥{price.toLocaleString("en-US")} × {quantity}
                      </span>

                      <strong>¥{subtotal.toLocaleString("en-US")}</strong>
                    </div>
                  </article>
                );
              })}

              <Link className="cart-continue-shopping" to="/packages">
                <span>←</span> Continue exploring
              </Link>
            </section>

            <aside className="cart-summary">
              <span className="cart-eyebrow">ORDER OVERVIEW</span>

              <h2>Trip summary</h2>

              <div className="cart-summary-row">
                <span>Selected items</span>
                <span>{rows.length}</span>
              </div>

              <div className="cart-summary-row">
                <span>Total travelers / tickets</span>
                <span>{totalTravelers}</span>
              </div>

              <div className="cart-summary-divider" />

              <div className="cart-summary-total">
                <span>Estimated total</span>
                <strong>¥{total.toLocaleString("en-US")}</strong>
              </div>

              <p className="cart-summary-note">
                Your final booking details will be reviewed during checkout.
              </p>

              <Link
                className="cart-primary-button cart-checkout-button"
                to="/checkout"
                onClick={(event) => {
                  if (!requireAuth()) {
                    event.preventDefault();
                  }
                }}
              >
                Continue to checkout <span>→</span>
              </Link>

              <div className="cart-trust-note">
                <span>✓</span>
                Review your travel details before confirming your booking.
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
