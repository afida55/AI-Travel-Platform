
import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API } from "../../services/api.js";
import { useCart } from "../../hooks/useCart.js";
import { useAuth } from "../../hooks/useAuth.js";
import "./Checkout.css";

const PENDING_BOOKING_KEY = "wanderlyPendingBookingId";

function normalizeDate(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function getBookingDates(booking) {
  const dates = (booking?.items || [])
    .map((item) => normalizeDate(item.date || item.travelDate))
    .filter(Boolean);

  return new Set(dates);
}

function hasDateOverlap(firstBooking, secondBooking) {
  const firstDates = getBookingDates(firstBooking);
  const secondDates = getBookingDates(secondBooking);

  return [...firstDates].some((date) => secondDates.has(date));
}

function normalizeStatus(status) {
  return String(status || "").trim().toLowerCase();
}

export default function Checkout() {
  const { cart, setCart } = useCart();
  const { user } = useAuth();
  const nav = useNavigate();

  const [f, setF] = useState({
    n: user?.name || "",
    p: "",
  });

  const [rows, setRows] = useState([]);
  const [orders, setOrders] = useState([]);
  const [savedBooking, setSavedBooking] = useState(null);

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("ALIPAY");
  const [simulateFailure, setSimulateFailure] = useState(false);

  const [pendingBookingId, setPendingBookingId] = useState(() => {
    const savedId = sessionStorage.getItem(PENDING_BOOKING_KEY);
    return savedId ? Number(savedId) : null;
  });

  const today = new Date();

  const minTravelDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const updateField = (key, value) => {
    setF((prev) => ({ ...prev, [key]: value }));
    setErr("");
    setMessage("");
  };

  const updateTravelDate = (index, date) => {
    setCart((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, date } : item
      )
    );

    setErr("");
    setMessage("");
  };

  const getTitle = (row) =>
    row.type === "ATTRACTION"
      ? row.data.name || row.data.title || "Attraction"
      : row.data.title || "Travel package";

  const getPrice = (row) =>
    Number(
      row.type === "ATTRACTION"
        ? row.data.entryFee || 0
        : row.data.price || 0
    );

  const cartTotal = rows.reduce(
    (sum, row) =>
      sum + getPrice(row) * Number(row.item.qty || 1),
    0
  );

  const savedBookingTotal = Number(
    savedBooking?.total ?? savedBooking?.totalAmount ?? cartTotal
  );

  const total = pendingBookingId ? savedBookingTotal : cartTotal;

  const loadOrders = useCallback(async () => {
    const result = await API.orders();
    const list = Array.isArray(result) ? result : [];
    setOrders(list);
    return list;
  }, []);

  // Load cart product details.
  useEffect(() => {
    let active = true;

    if (!cart.length) {
      setRows([]);
      setLoading(false);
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

        return { item, data, type, index };
      })
    )
      .then((result) => {
        if (active) {
          setRows(result.filter((row) => row.data));
        }
      })
      .catch((e) => {
        if (active) {
          setErr(e.message || "Unable to load booking details.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [cart]);

  // Load existing bookings and find a saved Pending booking.
  useEffect(() => {
    let active = true;

    if (!user) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    loadOrders()
      .then((list) => {
        if (!active || !pendingBookingId) return;

        const booking = list.find(
          (item) => Number(item.id) === Number(pendingBookingId)
        );

        if (!booking) {
          sessionStorage.removeItem(PENDING_BOOKING_KEY);
          setPendingBookingId(null);
          setSavedBooking(null);
          return;
        }

        if (normalizeStatus(booking.status) !== "pending") {
          sessionStorage.removeItem(PENDING_BOOKING_KEY);
          setPendingBookingId(null);
          setSavedBooking(null);
          return;
        }

        setSavedBooking(booking);
      })
      .catch((e) => {
        if (active) {
          setErr(e.message || "Unable to load your existing bookings.");
        }
      });

    return () => {
      active = false;
    };
  }, [user, pendingBookingId, loadOrders]);

  const getCartDates = () =>
    new Set(
      cart
        .map((item) => normalizeDate(item.date))
        .filter(Boolean)
    );

  const findExistingBookingForCart = (bookingList) => {
    const cartDates = getCartDates();

    if (!cartDates.size) return null;

    return bookingList.find((booking) => {
      const status = normalizeStatus(booking.status);

      if (status !== "pending" && status !== "paid") {
        return false;
      }

      const bookingDates = getBookingDates(booking);

      return [...cartDates].some((date) => bookingDates.has(date));
    });
  };

  const createBooking = async () => {
    if (busy) return;

    if (!f.n.trim() || !f.p.trim()) {
      setErr("Please enter your full name and phone number.");
      return;
    }

    if (rows.length !== cart.length) {
      setErr("Some booking details could not be loaded. Please try again.");
      return;
    }

    if (cart.some((item) => !item.date || item.date < minTravelDate)) {
      setErr("Choose today or a future travel date for every item.");
      return;
    }

    if (
      cart.some(
        (item) =>
          !Number.isInteger(Number(item.qty)) ||
          Number(item.qty) < 1 ||
          Number(item.qty) > 10
      )
    ) {
      setErr("Each item must have a quantity between 1 and 10.");
      return;
    }

    setBusy(true);
    setErr("");
    setMessage("");

    try {
      // Refresh bookings before creating a new one.
      const currentOrders = await loadOrders();

      const existingBooking = findExistingBookingForCart(currentOrders);

      if (existingBooking) {
        const status = normalizeStatus(existingBooking.status);

        if (status === "pending") {
          const shouldContinue = window.confirm(
            `You already have a Pending booking (#${existingBooking.id}) for one of these travel dates. Would you like to continue with that payment instead?`
          );

          if (shouldContinue) {
            sessionStorage.setItem(
              PENDING_BOOKING_KEY,
              String(existingBooking.id)
            );

            setPendingBookingId(Number(existingBooking.id));
            setSavedBooking(existingBooking);
            setMessage(
              `Booking #${existingBooking.id} is awaiting payment.`
            );
          } else {
            setErr(
              "Your existing booking is still Pending. Pay it from My Bookings or choose another travel date."
            );
          }

          return;
        }

        if (status === "paid") {
          setErr(
            "You already have a Paid booking for this travel date. Please choose another date and create a new booking."
          );
          return;
        }
      }

      const items = cart.map((item) => ({
        id: Number(item.id),
        type: String(item.type || "PACKAGE").toUpperCase(),
        date: normalizeDate(item.date),
        qty: Number(item.qty),
      }));

      const booking = await API.createOrder(items, {
        ...f,
        n: f.n.trim(),
        p: f.p.trim(),
      });

      if (!booking?.id) {
        throw new Error("Unable to create your booking.");
      }

      sessionStorage.setItem(
        PENDING_BOOKING_KEY,
        String(booking.id)
      );

      setPendingBookingId(Number(booking.id));
      setSavedBooking(booking);

      setMessage(
        `Booking #${booking.id} has been created and is awaiting payment.`
      );

      await loadOrders();
    } catch (e) {
      setErr(e.message || "Unable to create your booking.");
    } finally {
      setBusy(false);
    }
  };

  const pay = async () => {
    if (!pendingBookingId || busy) return;

    if (!savedBooking) {
      setErr(
        "Your saved booking details are not available. Please open My Bookings to continue payment."
      );
      return;
    }

    if (normalizeStatus(savedBooking.status) !== "pending") {
      setErr(
        "This booking is no longer awaiting payment. Please check My Bookings."
      );
      return;
    }

    const confirmed = window.confirm(
      `Booking #${pendingBookingId} is awaiting payment. Would you like to complete payment now?`
    );

    if (!confirmed) return;

    setBusy(true);
    setErr("");
    setMessage("");

    try {
      const payment = await API.processPayment(
        pendingBookingId,
        paymentMethod,
        simulateFailure
      );

      if (payment?.status !== "SUCCESS") {
        throw new Error(
          "Payment failed. Your booking is still Pending. You can try again."
        );
      }

      const completedBookingId = pendingBookingId;

      sessionStorage.removeItem(PENDING_BOOKING_KEY);
      setPendingBookingId(null);
      setSavedBooking(null);
      setCart([]);

      nav("/orders", {
        state: {
          bookingId: completedBookingId,
          transactionRef: payment.transactionRef,
          paymentSuccessful: true,
        },
      });
    } catch (e) {
      setErr(e.message || "Unable to process your payment.");
    } finally {
      setBusy(false);
    }
  };

  const cancelSavedPending = () => {
    if (busy) return;

    const confirmed = window.confirm(
      "Stop this checkout? Your Pending booking will remain available in My Bookings."
    );

    if (!confirmed) return;

    sessionStorage.removeItem(PENDING_BOOKING_KEY);
    setPendingBookingId(null);
    setSavedBooking(null);
    setMessage(
      "Your Pending booking was kept. You can pay for it later from My Bookings."
    );
  };

  if (!user) {
    return (
      <div className="checkout-page">
        <div className="checkout-notice">
          <h2>Please log in to continue</h2>
          <p>
            You need to log in before confirming your travel booking.
          </p>
          <Link className="checkout-button" to="/login">
            Log in <span>→</span>
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="checkout-page">
        <div className="checkout-notice">
          <h2>Loading booking details...</h2>
        </div>
      </div>
    );
  }

  // A saved Pending booking must remain payable even if the cart is empty.
  if (!cart.length && !pendingBookingId) {
    return (
      <div className="checkout-page">
        <div className="checkout-notice">
          <h2>Your cart is empty</h2>
          <p>Add a trip before proceeding to checkout.</p>
          <Link className="checkout-button" to="/packages">
            Explore destinations <span>→</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <section className="checkout-header">
        <span className="checkout-eyebrow">
          ALMOST READY FOR TAKEOFF
        </span>
        <h1>Complete your booking</h1>
        <p>
          Confirm your contact details and choose your payment method.
        </p>
      </section>

      <div className="checkout-container">
        <section className="checkout-form-card">
          {!pendingBookingId && (
            <>
              <div className="checkout-card-heading">
                <span className="checkout-step">01</span>
                <div>
                  <h2>Contact information</h2>
                  <p>Where can we reach you about your booking?</p>
                </div>
              </div>

              <div className="checkout-fields">
                <label className="checkout-field">
                  Full name
                  <input
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    value={f.n}
                    onChange={(e) => updateField("n", e.target.value)}
                    maxLength={100}
                    required
                  />
                </label>

                <label className="checkout-field">
                  Phone number
                  <input
                    type="tel"
                    autoComplete="tel"
                    placeholder="Enter your phone number"
                    value={f.p}
                    onChange={(e) => updateField("p", e.target.value)}
                    maxLength={30}
                    required
                  />
                </label>
              </div>
            </>
          )}

          <div className="checkout-card-heading">
            <span className="checkout-step">
              {pendingBookingId ? "01" : "02"}
            </span>
            <div>
              <h2>Payment method</h2>
              <p>Choose how you want to complete your demo payment.</p>
            </div>
          </div>

          <div className="checkout-payment-options">
            <label className="checkout-payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="ALIPAY"
                checked={paymentMethod === "ALIPAY"}
                onChange={(e) => setPaymentMethod(e.target.value)}
                disabled={busy}
              />
              <span>支付宝</span>
              <strong>Alipay</strong>
            </label>

            <label className="checkout-payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="WECHAT_PAY"
                checked={paymentMethod === "WECHAT_PAY"}
                onChange={(e) => setPaymentMethod(e.target.value)}
                disabled={busy}
              />
              <span>微信支付</span>
              <strong>WeChat Pay</strong>
            </label>

            <label className="checkout-payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="DEMO_CARD"
                checked={paymentMethod === "DEMO_CARD"}
                onChange={(e) => setPaymentMethod(e.target.value)}
                disabled={busy}
              />
              <span>💳</span>
              <strong>Demo Card</strong>
            </label>
          </div>

          <div className="checkout-payment-info">
            <span className="checkout-payment-icon">✓</span>
            <div>
              <strong>Secure demo payment</strong>
              <p>
                This is a university project simulation. No real money
                will be transferred, and no real card details are required.
              </p>
            </div>
          </div>

          <label className="checkout-demo-failure">
            <input
              type="checkbox"
              checked={simulateFailure}
              onChange={(e) => setSimulateFailure(e.target.checked)}
              disabled={busy}
            />
            Simulate payment failure (testing only)
          </label>

          {err && (
            <p className="checkout-error" role="alert">
              {err}
            </p>
          )}

          {message && (
            <p className="checkout-payment-info" role="status">
              {message}
            </p>
          )}

          {pendingBookingId && (
            <div className="checkout-payment-info">
              <span className="checkout-payment-icon">✓</span>
              <div>
                <strong>Booking #{pendingBookingId} created!</strong>
                <p>
                  Your booking is Pending and awaiting payment. After
                  successful payment, its status will change to Paid.
                </p>
              </div>
            </div>
          )}

          <button
            className="checkout-button checkout-confirm-button"
            type="button"
            onClick={pendingBookingId ? pay : createBooking}
            disabled={
              busy ||
              (pendingBookingId
                ? !savedBooking
                : rows.length !== cart.length || !cart.length)
            }
          >
            {busy
              ? "Processing..."
              : pendingBookingId
                ? `Pay ¥${total.toLocaleString()}`
                : "Create Booking"}
            {!busy && <span>→</span>}
          </button>

          {pendingBookingId && (
            <button
              className="checkout-back-link"
              type="button"
              onClick={cancelSavedPending}
              disabled={busy}
            >
              Continue payment later
            </button>
          )}

          <Link className="checkout-back-link" to="/cart">
            ← Return to cart
          </Link>

          {pendingBookingId && (
            <p>
              <Link to="/orders">View your Pending booking in My Bookings</Link>
            </p>
          )}
        </section>

        <aside className="checkout-summary">
          <span className="checkout-eyebrow">YOUR JOURNEY</span>
          <h2>Booking overview</h2>

          <div className="checkout-summary-items">
            {pendingBookingId && savedBooking ? (
              (savedBooking.items || []).map((item, index) => {
                const quantity = Number(item.qty || 1);
                const price = Number(item.price || 0);
                const title = item.title || "Travel item";
                const date = normalizeDate(item.date || item.travelDate);

                return (
                  <div
                    className="checkout-summary-item"
                    key={item.bookingItemId || item.id || index}
                  >
                    <div>
                      <strong>{title}</strong>
                      <p>
                        {String(item.type || item.itemType || "PACKAGE").toUpperCase() ===
                        "ATTRACTION"
                          ? "Individual attraction"
                          : "Travel package"}
                      </p>
                      <p>
                        Travel date: {date || "Not specified"}
                      </p>
                      <p>
                        {quantity} {quantity === 1 ? "traveler / ticket" : "travelers / tickets"}
                      </p>
                      <strong>
                        ¥{(price * quantity).toLocaleString()}
                      </strong>
                    </div>
                    <span>× {quantity}</span>
                  </div>
                );
              })
            ) : (
              rows.map((row) => {
                const { item, type, index } = row;
                const title = getTitle(row);
                const price = getPrice(row);
                const quantity = Number(item.qty || 1);

                return (
                  <div
                    className="checkout-summary-item"
                    key={`${type}-${item.id}-${index}`}
                  >
                    <div>
                      <strong>{title}</strong>

                      <p>
                        {type === "ATTRACTION"
                          ? "Individual attraction"
                          : "Travel package"}
                      </p>

                      <label className="checkout-travel-date">
                        {type === "ATTRACTION"
                          ? "Visit date"
                          : "Travel date"}

                        <input
                          type="date"
                          value={normalizeDate(item.date)}
                          min={minTravelDate}
                          onChange={(event) =>
                            updateTravelDate(index, event.target.value)
                          }
                          disabled={Boolean(pendingBookingId) || busy}
                          required
                        />
                      </label>

                      <p>
                        {quantity}{" "}
                        {type === "ATTRACTION"
                          ? quantity === 1
                            ? "ticket"
                            : "tickets"
                          : quantity === 1
                            ? "traveler"
                            : "travelers"}
                      </p>

                      <strong>
                        ¥{(price * quantity).toLocaleString()}
                      </strong>
                    </div>

                    <span>× {quantity}</span>
                  </div>
                );
              })
            )}
          </div>

          <div className="checkout-summary-total">
            <span>Estimated total</span>
            <strong>¥{total.toLocaleString()}</strong>
          </div>

          <div className="checkout-summary-note">
            <span>i</span>
            <p>
              Your booking is first saved as Pending (Awaiting Payment).
              After successful payment, its status changes to Paid.
              Admin approval will follow. Your vouchers are created after
              successful payment.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
