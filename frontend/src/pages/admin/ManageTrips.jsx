
import { useState } from "react";
import { API } from "../../services/api.js";
import { useFetch } from "../../hooks/useFetch.js";
import { TYPES } from "../../utils/constants.js";
import "./ManageTrips.css";

const empty = {
  title: "",
  city: "",
  type: "Tour",
  days: 1,
  price: 0,
  discountPercentage: 0,
  desc: "",
};

export default function ManageTrips() {
  const { data, reload } = useFetch(() => API.packages());

  const [f, setF] = useState(empty);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const set = (key) => (e) => {
    setF((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const save = async (e) => {
    e.preventDefault();
    setErr("");

    if (!f.title.trim() || !f.city.trim()) {
      setErr("Trip title and city are required.");
      return;
    }

    if (
      Number(f.days) < 1 ||
      !Number.isInteger(Number(f.days)) ||
      Number(f.price) < 0 ||
      !Number.isInteger(Number(f.price))
    ) {
      setErr("Please enter a valid duration and price.");
      return;
    }

    if (
      Number(f.discountPercentage) < 0 ||
      Number(f.discountPercentage) > 100 ||
      !Number.isInteger(Number(f.discountPercentage))
    ) {
      setErr("Discount must be a whole number between 0 and 100.");
      return;
    }

    try {
      setSaving(true);

      await API.saveTrip({
        ...f,
        title: f.title.trim(),
        city: f.city.trim(),
        days: Number(f.days) || 1,
        price: Number(f.price) || 0,
        discountPercentage: Number(f.discountPercentage) || 0,
      });

      setF(empty);
      setErr("");
      reload();
    } catch (e) {
      setErr(e.message || "Unable to save the trip.");
    } finally {
      setSaving(false);
    }
  };

  const editTrip = (trip) => {
    setF({
      ...empty,
      ...trip,
      days: trip.days ?? 1,
      price: trip.price ?? 0,
      discountPercentage: trip.discountPercentage ?? 0,
    });

    setErr("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setF(empty);
    setErr("");
  };

  const deleteTrip = async (id) => {
    if (!window.confirm("Are you sure you want to delete this trip?")) {
      return;
    }

    try {
      setDeletingId(id);
      await API.deleteTrip(id);

      if (f.id === id) {
        setF(empty);
        setErr("");
      }

      reload();
    } catch (e) {
      setErr(e.message || "Unable to delete the trip.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="manage-trips-page">
      <div className="manage-trips-heading">
        <div>
          <span className="manage-trips-eyebrow">
            WANDERLY MANAGEMENT
          </span>
          <h1>Manage Trips</h1>
          <p>
            Create, update, and organize travel packages for your customers.
          </p>
        </div>

        <div className="manage-trips-count">
          <span className="manage-trips-count-number">
            {data?.length ?? 0}
          </span>
          <span>Travel packages</span>
        </div>
      </div>

      <section className="trip-form-card">
        <div className="trip-form-heading">
          <div className="trip-form-heading-icon">
            {f.id ? "✎" : "+"}
          </div>

          <div>
            <h2>
              {f.id ? "Edit Travel Package" : "Create a New Trip"}
            </h2>
            <p>
              {f.id
                ? "Update the information for this destination."
                : "Add a new destination or experience to Wanderly."}
            </p>
          </div>
        </div>

        <form className="trip-management-form" onSubmit={save}>
          <div className="trip-form-grid">
            <div className="trip-field">
              <label htmlFor="trip-title">Trip Title *</label>
              <input
                id="trip-title"
                type="text"
                placeholder="e.g. Mountain Escape Adventure"
                value={f.title}
                onChange={set("title")}
                required
              />
            </div>

            <div className="trip-field">
              <label htmlFor="trip-city">Destination City *</label>
              <input
                id="trip-city"
                type="text"
                placeholder="e.g. Chengdu"
                value={f.city}
                onChange={set("city")}
                required
              />
            </div>

            <div className="trip-field">
              <label htmlFor="trip-type">Travel Category</label>
              <select
                id="trip-type"
                value={f.type}
                onChange={set("type")}
              >
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="trip-field">
              <label htmlFor="trip-days">Duration (days)</label>
              <input
                id="trip-days"
                type="number"
                min="1"
                value={f.days}
                onChange={set("days")}
                required
              />
            </div>

            <div className="trip-field">
              <label htmlFor="trip-price">Price (¥)</label>
              <input
                id="trip-price"
                type="number"
                min="0"
                step="1"
                value={f.price}
                onChange={set("price")}
                required
              />
            </div>

            <div className="trip-field">
              <label htmlFor="trip-discount">
                Discount Percentage (%)
              </label>
              <input
                id="trip-discount"
                type="number"
                min="0"
                max="100"
                step="1"
                placeholder="e.g. 20"
                value={f.discountPercentage}
                onChange={set("discountPercentage")}
                required
              />
              <small>
                Enter 0 for no discount, or a value between 1 and 100.
              </small>
            </div>

            <div className="trip-field trip-description-field">
              <label htmlFor="trip-description">
                Trip Description
              </label>
              <textarea
                id="trip-description"
                placeholder="Describe the destination, activities, highlights, and travel experience..."
                value={f.desc ?? ""}
                onChange={set("desc")}
                rows="4"
              />
            </div>
          </div>

          {err && (
            <div className="trip-form-error">
              {err}
            </div>
          )}

          <div className="trip-form-actions">
            {f.id && (
              <button
                type="button"
                className="trip-btn trip-btn-secondary"
                onClick={cancelEdit}
                disabled={saving}
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              className="trip-btn trip-btn-primary"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : f.id
                  ? "Save Changes"
                  : "＋ Add Travel Package"}
            </button>
          </div>
        </form>
      </section>

      <section className="trip-list-section">
        <div className="trip-list-heading">
          <div>
            <h2>Travel Packages</h2>
            <p>Manage the destinations available on your platform.</p>
          </div>

          <span className="trip-list-total">
            {data?.length ?? 0} packages
          </span>
        </div>

        {!data ? (
          <div className="trip-list-message">
            Loading travel packages...
          </div>
        ) : data.length === 0 ? (
          <div className="trip-list-message">
            <span className="trip-empty-icon">✈</span>
            <h3>No travel packages yet</h3>
            <p>Create your first trip using the form above.</p>
          </div>
        ) : (
          <div className="trip-management-list">
            {data.map((trip) => (
              <article
                className="trip-management-card"
                key={trip.id}
              >
                <div className="trip-card-symbol">✈</div>

                <div className="trip-card-content">
                  <div className="trip-card-title-row">
                    <h3>{trip.title}</h3>
                    <span className="trip-card-type">
                      {trip.type}
                    </span>
                  </div>

                  <div className="trip-card-location">
                    <span>⌖</span> {trip.city}
                  </div>

                  {trip.desc && (
                    <p className="trip-card-description">
                      {trip.desc}
                    </p>
                  )}

                  <div className="trip-card-details">
                    <span>
                      <strong>{trip.days ?? 1}</strong> days
                    </span>

                    <span className="trip-card-price">
                      ¥{Number(trip.price ?? 0).toLocaleString()}
                    </span>

                    <span className="trip-card-discount">
                      {Number(trip.discountPercentage ?? 0)}% OFF
                    </span>
                  </div>
                </div>

                <div className="trip-card-actions">
                  <button
                    type="button"
                    className="trip-btn trip-btn-edit"
                    onClick={() => editTrip(trip)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="trip-btn trip-btn-delete"
                    onClick={() => deleteTrip(trip.id)}
                    disabled={deletingId === trip.id}
                  >
                    {deletingId === trip.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
