
import { useState } from "react";
import { API } from "../../services/api.js";
import { useFetch } from "../../hooks/useFetch.js";
import { STATUSES } from "../../utils/constants.js";
import "./ManageOrders.css";

export default function ManageOrders() {
  const { data, reload, error } = useFetch(() => API.allOrders());
  const [updatingId, setUpdatingId] = useState(null);
  const [actionError, setActionError] = useState("");

  const updateStatus = async (orderId, status) => {
    setActionError("");

    try {
      setUpdatingId(orderId);
      await API.setOrderStatus(orderId, status);
      reload();
    } catch (e) {
      setActionError(e.message || "Unable to update order status.");
    } finally {
      setUpdatingId(null);
    }
  };

  if (error) {
    return (
      <div className="orders-message orders-error">
        <h3>Unable to load orders</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="orders-loading">
        <span className="orders-spinner" />
        <p>Loading orders...</p>
      </div>
    );
  }

  const formatPrice = (price) =>
    `¥${Number(price ?? 0).toLocaleString()}`;

  const getStatusClass = (status) =>
    String(status ?? "pending")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");

  return (
    <div className="manage-orders-page">
      <div className="manage-orders-heading">
        <div>
          <span className="manage-orders-eyebrow">
            WANDERLY MANAGEMENT
          </span>
          <h1>Manage Orders</h1>
          <p>Review customer bookings and manage their order status.</p>
        </div>

        <div className="orders-total-card">
          <span className="orders-total-number">{data.length}</span>
          <span>Total Orders</span>
        </div>
      </div>

      {actionError && (
        <div className="orders-action-error">{actionError}</div>
      )}

      <section className="orders-list-section">
        <div className="orders-list-heading">
          <div>
            <h2>Customer Bookings</h2>
            <p>View orders and update booking progress.</p>
          </div>
          <span className="orders-list-count">
            {data.length} {data.length === 1 ? "order" : "orders"}
          </span>
        </div>

        {data.length === 0 ? (
          <div className="orders-empty">
            <div className="orders-empty-icon">▤</div>
            <h3>No orders yet</h3>
            <p>Customer bookings will appear here when they are created.</p>
          </div>
        ) : (
          <div className="orders-list">
            {data.map((order) => {
              const statusClass = getStatusClass(order.status);

              return (
                <article className="order-card" key={order.id}>
                  <div className="order-card-top">
                    <div className="order-card-icon">▤</div>

                    <div className="order-card-main">
                      <div className="order-card-title-row">
                        <h3>Order #{order.id}</h3>
                        <span
                          className={`order-status-badge ${statusClass}`}
                        >
                          <span className="order-status-dot" />
                          {order.status || "Pending"}
                        </span>
                      </div>

                      <p className="order-card-date">
                        Customer: {order.user || "Unknown"}
                      </p>

                      <p className="order-card-date">
                        Booking date: {order.date || "Not available"}
                      </p>
                    </div>
                  </div>

                  <div className="order-card-details">
                    <div className="order-detail-item">
                      <span className="order-detail-label">Items</span>
                      <strong>
                        {order.items?.length ?? 0}{" "}
                        {(order.items?.length ?? 0) === 1 ? "item" : "items"}
                      </strong>
                    </div>
                    {order.items?.length > 0 && (
                      <div className="order-items-list">
                        <span className="order-detail-label">Booked items</span>

                        {order.items.map((item, index) => (
                          <div className="order-item-row" key={item.id ?? index}>
                            <span>{item.title}</span>
                            <span>
                              × {item.qty} — {formatPrice(item.price)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="order-detail-item">
                      <span className="order-detail-label">Order Total</span>
                      <strong className="order-total-price">
                        {formatPrice(order.total)}
                      </strong>
                    </div>
                  </div>

                  <div className="order-card-footer">
                    <label htmlFor={`order-status-${order.id}`}>
                      Update status
                    </label>

                    <select
                      id={`order-status-${order.id}`}
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) =>
                        updateStatus(order.id, e.target.value)
                      }
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>

                    {updatingId === order.id && (
                      <span className="order-updating">Saving...</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}