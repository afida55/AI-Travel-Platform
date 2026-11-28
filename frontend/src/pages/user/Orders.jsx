
import { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { API } from "../../services/api.js";
import { useAuth } from "../../hooks/useAuth.js";
import "./Orders.css";

export default function Orders() {
  const { user } = useAuth();
  const location = useLocation();

  const [list, setList] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("ALIPAY");
  const [paymentBusyId, setPaymentBusyId] = useState(null);

  const [message, setMessage] = useState(() =>
    location.state?.bookingId
      ? `Booking #${location.state.bookingId} was saved successfully.`
      : ""
  );

  // Load bookings and vouchers.
  const load = useCallback(async () => {
    setErr("");

    try {
      const [bookingData, voucherData] = await Promise.all([
        API.orders(),
        API.myVouchers(),
      ]);

      setList(bookingData);
      setVouchers(voucherData);
    } catch (e) {
      setErr(e.message || "Unable to load your bookings.");
    }
  }, []);

  useEffect(() => {
    if (user) {
      load();
    } else {
      setList(null);
      setVouchers([]);
    }
  }, [user, load]);

  // Extract the travel dates from a booking.
  const getBookingDates = (booking) => {
    return new Set(
      (booking.items || [])
        .map((item) => String(item.date || "").slice(0, 10))
        .filter(Boolean)
    );
  };

  // Check whether another paid booking already uses the same date.
  const hasPaidBookingOnSameDate = (booking) => {
    if (!list || !booking) return false;

    const selectedDates = getBookingDates(booking);

    if (selectedDates.size === 0) return false;

    return list.some((other) => {
      if (Number(other.id) === Number(booking.id)) {
        return false;
      }

      if (String(other.status || "").toLowerCase() !== "paid") {
        return false;
      }

      const otherDates = getBookingDates(other);

      return [...selectedDates].some((date) =>
        otherDates.has(date)
      );
    });
  };

  // Cancel a booking.
  const cancelBooking = async (id) => {
    if (busyId !== null || paymentBusyId !== null) return;

    const confirmed = window.confirm(
      `Are you sure you want to cancel booking #${id}?`
    );

    if (!confirmed) return;

    setBusyId(id);
    setErr("");
    setMessage("");

    try {
      await API.cancel(id);

      setMessage(`Booking #${id} has been cancelled.`);
      await load();
    } catch (e) {
      setErr(e.message || "Unable to cancel this booking.");
    } finally {
      setBusyId(null);
    }
  };

  // Pay for a selected booking.
  const payBooking = async (booking) => {
    const id = Number(booking.id);

    if (paymentBusyId !== null || busyId !== null) return;

    // Do not allow payment for another booking on an already-paid date.
    if (hasPaidBookingOnSameDate(booking)) {
      setErr(
        "You already have a paid booking for this travel date. Please choose another date and create a new booking."
      );
      setMessage("");
      return;
    }

    // Explain that the selected booking is awaiting payment.
    const confirmed = window.confirm(
      `Booking #${id} is awaiting payment. Would you like to complete payment now?`
    );

    if (!confirmed) return;

    setPaymentBusyId(id);
    setErr("");
    setMessage("");

    try {
      // Send the selected booking ID exactly once.
      const payment = await API.processPayment(
        id,
        paymentMethod,
        false
      );

      if (payment?.status !== "SUCCESS") {
        throw new Error(
          "Payment was unsuccessful. Your booking is still awaiting payment."
        );
      }

      setMessage(
        `Payment successful for booking #${id}. Your voucher is being generated.`
      );

      // Reload bookings and vouchers after successful payment.
      await load();
    } catch (e) {
      setErr(e.message || "Unable to process payment.");
    } finally {
      setPaymentBusyId(null);
    }
  };

  // Find the voucher belonging to a booking item.
  const findVoucher = (booking, item) =>
    vouchers.find(
      (voucher) =>
        Number(voucher.bookingId) === Number(booking.id) &&
        Number(voucher.bookingItemId) === Number(item.bookingItemId)
    );

  if (!user) {
    return (
      <div className="orders-page">
        <div className="orders-notice">
          <h2>Log in to view your bookings</h2>
          <p>Sign in to manage your upcoming travel plans.</p>
          <Link className="orders-primary-button" to="/login">
            Log in <span>→</span>
          </Link>
        </div>
      </div>
    );
  }

  if (list === null && !err) {
    return (
      <div className="orders-status">
        Loading your bookings...
      </div>
    );
  }

  return (
    <div className="orders-page">
      <section className="orders-header">
        <span className="orders-eyebrow">
          YOUR TRAVEL JOURNAL
        </span>

        <h1>My bookings</h1>

        <p>
          Keep track of your adventures and manage your reservations.
        </p>
      </section>

      <div className="orders-container">
        {err && (
          <p className="orders-error" role="alert">
            {err}
          </p>
        )}

        {message && (
          <p className="orders-success" role="status">
            {message}
          </p>
        )}

        {list === null ? (
          <button
            type="button"
            className="orders-retry-button"
            onClick={load}
          >
            Try loading again
          </button>
        ) : list.length === 0 ? (
          <div className="orders-empty">
            <div className="orders-empty-icon">✈</div>

            <h2>Your next adventure awaits</h2>

            <p>
              You haven't made any bookings yet. Explore our trips
              and start planning your next journey.
            </p>

            <Link className="orders-primary-button" to="/packages">
              Explore destinations <span>→</span>
            </Link>
          </div>
        ) : (
          <>
            <div className="orders-section-heading">
              <div>
                <h2>Your reservations</h2>
                <p>All your bookings in one place.</p>
              </div>

              <span className="orders-count">
                {list.length}{" "}
                {list.length === 1 ? "booking" : "bookings"}
              </span>
            </div>

            <div className="orders-list">
              {list.map((o) => {
                const status = String(o.status || "Unknown");
                const normalizedStatus = status.toLowerCase();

                const pending = normalizedStatus === "pending";
                const paid = normalizedStatus === "paid";
                const cancelled = normalizedStatus === "cancelled";

                const canCancel = pending || paid;

                return (
                  <article className="orders-card" key={o.id}>
                    <div className="orders-card-top">
                      <div>
                        <span className="orders-card-label">
                          BOOKING REFERENCE
                        </span>

                        <h3>Booking #{o.id}</h3>
                      </div>

                      <span
                        className={`orders-status-badge ${
                          paid
                            ? "is-paid"
                            : cancelled
                              ? "is-cancelled"
                              : "is-other"
                        }`}
                      >
                        {pending ? "Awaiting Payment" : status}
                      </span>
                    </div>

                    <div className="orders-card-details">
                      <div className="orders-detail-item">
                        <span className="orders-detail-label">
                          Booking date
                        </span>

                        <strong>{o.date || "Not available"}</strong>
                      </div>

                      <div className="orders-detail-item">
                        <span className="orders-detail-label">
                          Items
                        </span>

                        <strong>
                          {o.items?.length ?? 0}{" "}
                          {(o.items?.length ?? 0) === 1
                            ? "item"
                            : "items"}
                        </strong>
                      </div>

                      <div className="orders-detail-item">
                        <span className="orders-detail-label">
                          Total amount
                        </span>

                        <strong className="orders-total">
                          ¥{Number(o.total || 0).toLocaleString()}
                        </strong>
                      </div>
                    </div>

                    {o.items?.length > 0 && (
                      <div className="orders-trip-list">
                        {o.items.map((item, index) => {
                          const type = String(
                            item.type || "PACKAGE"
                          ).toUpperCase();

                          const attraction = type === "ATTRACTION";
                          const quantity = Number(item.qty || 1);
                          const price = Number(item.price || 0);

                          const voucher = findVoucher(o, item);

                          return (
                            <div
                              className="orders-trip-item"
                              key={`${type}-${item.id}-${index}`}
                            >
                              <div>
                                <span className="orders-item-type">
                                  {attraction
                                    ? "ATTRACTION"
                                    : "TRAVEL PACKAGE"}
                                </span>

                                <strong>
                                  {item.title ||
                                    `${attraction ? "Attraction" : "Trip"} #${item.id}`}
                                </strong>

                                <p>
                                  {attraction
                                    ? "Visit date: "
                                    : "Travel date: "}
                                  {item.date || "Not available"}
                                </p>

                                <p>
                                  {quantity}{" "}
                                  {attraction
                                    ? quantity === 1
                                      ? "ticket"
                                      : "tickets"
                                    : quantity === 1
                                      ? "traveler"
                                      : "travelers"}
                                </p>
                              </div>

                              <span>
                                ¥{(price * quantity).toLocaleString()}
                              </span>

                              {voucher && (
                                <div className="orders-voucher">
                                  <div className="orders-voucher-info">
                                    <span className="orders-voucher-label">
                                      WANDERLY DIGITAL VOUCHER
                                    </span>

                                    <h4>{voucher.packageTitle}</h4>

                                    <p>Voucher code</p>

                                    <strong className="orders-voucher-code">
                                      {voucher.voucherCode}
                                    </strong>

                                    <p>
                                      Travel date: {voucher.travelDate}
                                    </p>

                                    <span
                                      className={`orders-voucher-status ${voucher.status?.toLowerCase()}`}
                                    >
                                      {voucher.status}
                                    </span>
                                  </div>

                                  <div className="orders-voucher-qr">
                                    <QRCodeSVG
                                      value={voucher.voucherCode}
                                      size={144}
                                      level="M"
                                      includeMargin
                                    />

                                    <span>
                                      Show this QR code at verification
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="orders-card-footer">
                      <span className="orders-footer-note">
                        {cancelled
                          ? "This booking has been cancelled."
                          : pending
                            ? "Your booking is awaiting payment."
                            : paid
                              ? "Payment received. Awaiting admin approval."
                              : "Thank you for choosing Wanderly."}
                      </span>

                      <div className="orders-card-actions">
                        {pending && (
                          <>
                            <select
                              className="orders-payment-select"
                              value={paymentMethod}
                              onChange={(e) =>
                                setPaymentMethod(e.target.value)
                              }
                              disabled={paymentBusyId !== null}
                              aria-label={`Payment method for booking ${o.id}`}
                            >
                              <option value="ALIPAY">Alipay</option>
                              <option value="WECHAT_PAY">WeChat Pay</option>
                              <option value="DEMO_CARD">Demo Card</option>
                            </select>

                            <button
                              className="orders-primary-button"
                              type="button"
                              disabled={
                                paymentBusyId !== null ||
                                busyId !== null
                              }
                              onClick={() => payBooking(o)}
                            >
                              {paymentBusyId === o.id
                                ? "Processing..."
                                : "Pay now"}
                            </button>
                          </>
                        )}

                        {canCancel && (
                          <button
                            className="orders-cancel-button"
                            type="button"
                            disabled={
                              busyId !== null ||
                              paymentBusyId !== null
                            }
                            onClick={() => cancelBooking(o.id)}
                          >
                            {busyId === o.id
                              ? "Cancelling..."
                              : "Cancel booking"}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
