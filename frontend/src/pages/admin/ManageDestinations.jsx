
import { useState } from "react";
import { API } from "../../services/api.js";
import { useFetch } from "../../hooks/useFetch.js";
import "./ManageTrips.css";

const empty = {
  name: "",
  country: "China",
  description: "",
  img: "",
  featured: false,
  active: true,
  rating: "",
  recommendedDays: 1,
  accommodationMin: "",
  accommodationMax: "",
  foodMin: "",
  foodMax: "",
  transportMin: "",
  transportMax: "",
};

const budgetFields = [
  ["accommodationMin", "Accommodation minimum"],
  ["accommodationMax", "Accommodation maximum"],
  ["foodMin", "Food minimum"],
  ["foodMax", "Food maximum"],
  ["transportMin", "Transport minimum"],
  ["transportMax", "Transport maximum"],
];

export default function ManageDestinations() {
  const { data, reload } = useFetch(() => API.adminDestinations());

  const [f, setF] = useState(empty);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const set = (key) => (e) => {
    const value =
      e.target.type === "checkbox" ? e.target.checked : e.target.value;

    setF((prev) => ({ ...prev, [key]: value }));
  };

  const save = async (e) => {
    e.preventDefault();
    setErr("");

    if (!f.name.trim()) {
      setErr("Destination name is required.");
      return;
    }

    if (
      Number(f.recommendedDays) < 1 ||
      !Number.isInteger(Number(f.recommendedDays))
    ) {
      setErr("Recommended days must be at least 1.");
      return;
    }

    for (const [key, label] of budgetFields) {
      if (f[key] !== "" && Number(f[key]) < 0) {
        setErr(`${label} cannot be negative.`);
        return;
      }
    }

    try {
      setSaving(true);

      const payload = {
        ...f,
        name: f.name.trim(),
        country: f.country.trim() || "China",
        recommendedDays: Number(f.recommendedDays),
        rating: f.rating === "" ? null : Number(f.rating),
      };

      budgetFields.forEach(([key]) => {
        payload[key] = f[key] === "" ? null : Number(f[key]);
      });

      await API.saveDestination({
        ...payload,
        id: f.id,
      });

      setF(empty);
      reload();
    } catch (e) {
      setErr(e.message || "Unable to save destination.");
    } finally {
      setSaving(false);
    }
  };

  const edit = (destination) => {
    setF({
      ...empty,
      ...destination,
      rating: destination.rating ?? "",
      recommendedDays: destination.recommendedDays ?? 1,
      accommodationMin: destination.accommodationMin ?? "",
      accommodationMax: destination.accommodationMax ?? "",
      foodMin: destination.foodMin ?? "",
      foodMax: destination.foodMax ?? "",
      transportMin: destination.transportMin ?? "",
      transportMax: destination.transportMax ?? "",
    });

    setErr("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setF(empty);
    setErr("");
  };

  const deleteDestination = async (id) => {
    if (!window.confirm("Are you sure you want to delete this destination?")) {
      return;
    }

    try {
      setDeletingId(id);
      setErr("");
      await API.deleteDestination(id);

      if (f.id === id) setF(empty);
      reload();
    } catch (e) {
      setErr(e.message || "Unable to delete destination.");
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
          <h1>Manage Destinations</h1>
          <p>
            Create and manage the destinations available to travelers.
          </p>
        </div>

        <div className="manage-trips-count">
          <span className="manage-trips-count-number">
            {data?.length ?? 0}
          </span>
          <span>Destinations</span>
        </div>
      </div>

      <section className="trip-form-card">
        <div className="trip-form-heading">
          <div className="trip-form-heading-icon">
            {f.id ? "✎" : "+"}
          </div>
          <div>
            <h2>{f.id ? "Edit Destination" : "Add a Destination"}</h2>
            <p>
              Enter destination details, images, and estimated daily costs.
            </p>
          </div>
        </div>

        <form className="trip-management-form" onSubmit={save}>
          <div className="trip-form-grid">
            <div className="trip-field">
              <label htmlFor="destination-name">Destination name *</label>
              <input
                id="destination-name"
                value={f.name}
                onChange={set("name")}
                placeholder="e.g. Chengdu"
                required
              />
            </div>

            <div className="trip-field">
              <label htmlFor="destination-country">Country</label>
              <input
                id="destination-country"
                value={f.country}
                onChange={set("country")}
                placeholder="e.g. China"
              />
            </div>

            <div className="trip-field">
              <label htmlFor="destination-image">Image URL</label>
              <input
                id="destination-image"
                value={f.img}
                onChange={set("img")}
                placeholder="https://example.com/image.jpg"
              />
            </div>

            <div className="trip-field">
              <label htmlFor="destination-rating">Rating</label>
              <input
                id="destination-rating"
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={f.rating}
                onChange={set("rating")}
                placeholder="e.g. 4.8"
              />
            </div>

            <div className="trip-field">
              <label htmlFor="destination-days">Recommended days</label>
              <input
                id="destination-days"
                type="number"
                min="1"
                step="1"
                value={f.recommendedDays}
                onChange={set("recommendedDays")}
              />
            </div>

            {budgetFields.map(([key, label]) => (
              <div className="trip-field" key={key}>
                <label htmlFor={`destination-${key}`}>
                  {label} (¥)
                </label>
                <input
                  id={`destination-${key}`}
                  type="number"
                  min="0"
                  step="0.01"
                  value={f[key]}
                  onChange={set(key)}
                  placeholder="0"
                />
              </div>
            ))}

            <div className="trip-field trip-description-field">
              <label htmlFor="destination-description">
                Description
              </label>
              <textarea
                id="destination-description"
                rows="4"
                value={f.description}
                onChange={set("description")}
                placeholder="Describe this destination..."
              />
            </div>

            <div className="trip-field">
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(f.featured)}
                  onChange={set("featured")}
                />
                {" "}Featured destination
              </label>
            </div>

            <div className="trip-field">
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(f.active)}
                  onChange={set("active")}
                />
                {" "}Active and visible to travelers
              </label>
            </div>
          </div>

          {err && <div className="trip-form-error">{err}</div>}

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
                  : "＋ Add Destination"}
            </button>
          </div>
        </form>
      </section>

      <section className="trip-list-section">
        <div className="trip-list-heading">
          <div>
            <h2>All Destinations</h2>
            <p>Update destination information and visibility.</p>
          </div>
          <span className="trip-list-total">
            {data?.length ?? 0} destinations
          </span>
        </div>

        {!data ? (
          <div className="trip-list-message">Loading destinations...</div>
        ) : data.length === 0 ? (
          <div className="trip-list-message">
            <span className="trip-empty-icon">⌖</span>
            <h3>No destinations yet</h3>
            <p>Add your first destination using the form above.</p>
          </div>
        ) : (
          <div className="trip-management-list">
            {data.map((destination) => (
              <article className="trip-management-card" key={destination.id}>
                <div className="trip-card-symbol">⌖</div>

                <div className="trip-card-content">
                  <div className="trip-card-title-row">
                    <h3>{destination.name}</h3>
                    <span className="trip-card-type">
                      {destination.country || "No country"}
                    </span>
                  </div>

                  {destination.description && (
                    <p className="trip-card-description">
                      {destination.description}
                    </p>
                  )}

                  <div className="trip-card-details">
                    <span>
                      <strong>{destination.recommendedDays ?? 1}</strong> days
                    </span>
                    {destination.rating != null && (
                      <span>★ {destination.rating}</span>
                    )}
                    <span>
                      {destination.active ? "Active" : "Inactive"}
                    </span>
                    {destination.featured && <span>Featured</span>}
                  </div>
                </div>

                <div className="trip-card-actions">
                  <button
                    type="button"
                    className="trip-btn trip-btn-edit"
                    onClick={() => edit(destination)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="trip-btn trip-btn-delete"
                    onClick={() => deleteDestination(destination.id)}
                    disabled={deletingId === destination.id}
                  >
                    {deletingId === destination.id ? "Deleting..." : "Delete"}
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
