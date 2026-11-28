
import { useState } from "react";
import { API } from "../../services/api.js";
import { useFetch } from "../../hooks/useFetch.js";
import "./ManageTrips.css";

const empty = {
  destinationId: "",
  name: "",
  description: "",
  img: "",
  category: "",
  featured: false,
  active: true,
  latitude: "",
  longitude: "",
  entryFee: "0",
  currency: "CNY",
  rating: "",
  visitingDuration: "",
  address: "",
  openingHours: "",
  ticketInfo: "",
};

export default function ManageActivities() {
  const { data: attractions, reload: reloadAttractions } =
    useFetch(() => API.adminAttractions());

  const { data: destinations } =
    useFetch(() => API.adminDestinations());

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

    if (!f.destinationId) {
      setErr("Please select a destination.");
      return;
    }

    if (!f.name.trim()) {
      setErr("Attraction name is required.");
      return;
    }

    if (f.entryFee !== "" && Number(f.entryFee) < 0) {
      setErr("Entry fee cannot be negative.");
      return;
    }

    if (
      f.rating !== "" &&
      (Number(f.rating) < 0 || Number(f.rating) > 5)
    ) {
      setErr("Rating must be between 0 and 5.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...f,
        destinationId: Number(f.destinationId),
        name: f.name.trim(),
        entryFee: f.entryFee === "" ? 0 : Number(f.entryFee),
        rating: f.rating === "" ? null : Number(f.rating),
        latitude: f.latitude === "" ? null : Number(f.latitude),
        longitude: f.longitude === "" ? null : Number(f.longitude),
      };

      await API.saveAttraction({
        ...payload,
        id: f.id,
      });

      setF(empty);
      reloadAttractions();
    } catch (e) {
      setErr(e.message || "Unable to save attraction.");
    } finally {
      setSaving(false);
    }
  };

  const edit = (attraction) => {
    setF({
      ...empty,
      ...attraction,
      destinationId: String(attraction.destinationId ?? ""),
      entryFee: attraction.entryFee ?? "0",
      rating: attraction.rating ?? "",
      latitude: attraction.latitude ?? "",
      longitude: attraction.longitude ?? "",
    });

    setErr("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setF(empty);
    setErr("");
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this attraction?")) return;

    try {
      setDeletingId(id);
      setErr("");

      await API.deleteAttraction(id);
      if (f.id === id) setF(empty);

      reloadAttractions();
    } catch (e) {
      setErr(e.message || "Unable to delete attraction.");
    } finally {
      setDeletingId(null);
    }
  };

  const destinationName = (id) =>
    destinations?.find((d) => d.id === id)?.name || "Unknown destination";

  return (
    <div className="manage-trips-page">
      <div className="manage-trips-heading">
        <div>
          <span className="manage-trips-eyebrow">
            WANDERLY MANAGEMENT
          </span>
          <h1>Manage Activities</h1>
          <p>
            Manage attractions, ticket details, and destination assignments.
          </p>
        </div>

        <div className="manage-trips-count">
          <span className="manage-trips-count-number">
            {attractions?.length ?? 0}
          </span>
          <span>Activities</span>
        </div>
      </div>

      <section className="trip-form-card">
        <div className="trip-form-heading">
          <div className="trip-form-heading-icon">
            {f.id ? "✎" : "+"}
          </div>
          <div>
            <h2>{f.id ? "Edit Activity" : "Add an Activity"}</h2>
            <p>
              Add attraction information and assign it to a destination.
            </p>
          </div>
        </div>

        <form onSubmit={save}>
          <div className="trip-form-grid">
            <div className="trip-field">
              <label htmlFor="activity-destination">Destination *</label>
              <select
                id="activity-destination"
                value={f.destinationId}
                onChange={set("destinationId")}
                required
              >
                <option value="">Select destination</option>
                {(destinations || []).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="trip-field">
              <label htmlFor="activity-name">Attraction name *</label>
              <input
                id="activity-name"
                value={f.name}
                onChange={set("name")}
                placeholder="e.g. Chengdu Research Base"
                required
              />
            </div>

            <div className="trip-field">
              <label htmlFor="activity-category">Category</label>
              <input
                id="activity-category"
                value={f.category}
                onChange={set("category")}
                placeholder="e.g. Nature, Culture, Food"
              />
            </div>

            <div className="trip-field">
              <label htmlFor="activity-image">Image URL</label>
              <input
                id="activity-image"
                value={f.img}
                onChange={set("img")}
                placeholder="https://example.com/image.jpg"
              />
            </div>

            <div className="trip-field">
              <label htmlFor="activity-fee">Entry fee</label>
              <input
                id="activity-fee"
                type="number"
                min="0"
                step="0.01"
                value={f.entryFee}
                onChange={set("entryFee")}
              />
            </div>

            <div className="trip-field">
              <label htmlFor="activity-currency">Currency</label>
              <input
                id="activity-currency"
                value={f.currency}
                onChange={set("currency")}
                placeholder="CNY"
              />
            </div>

            <div className="trip-field">
              <label htmlFor="activity-rating">Rating (0–5)</label>
              <input
                id="activity-rating"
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
              <label htmlFor="activity-duration">Visiting duration</label>
              <input
                id="activity-duration"
                value={f.visitingDuration}
                onChange={set("visitingDuration")}
                placeholder="e.g. 2–3 hours"
              />
            </div>

            <div className="trip-field">
              <label htmlFor="activity-latitude">Latitude</label>
              <input
                id="activity-latitude"
                type="number"
                step="any"
                value={f.latitude}
                onChange={set("latitude")}
                placeholder="Optional"
              />
            </div>

            <div className="trip-field">
              <label htmlFor="activity-longitude">Longitude</label>
              <input
                id="activity-longitude"
                type="number"
                step="any"
                value={f.longitude}
                onChange={set("longitude")}
                placeholder="Optional"
              />
            </div>

            <div className="trip-field">
              <label htmlFor="activity-address">Address</label>
              <input
                id="activity-address"
                value={f.address}
                onChange={set("address")}
                placeholder="Attraction address"
              />
            </div>

            <div className="trip-field">
              <label htmlFor="activity-hours">Opening hours</label>
              <input
                id="activity-hours"
                value={f.openingHours}
                onChange={set("openingHours")}
                placeholder="e.g. 09:00–17:00"
              />
            </div>

            <div className="trip-field trip-description-field">
              <label htmlFor="activity-ticket-info">Ticket information</label>
              <textarea
                id="activity-ticket-info"
                rows="3"
                value={f.ticketInfo}
                onChange={set("ticketInfo")}
                placeholder="Ticket requirements, booking details, or other notes..."
              />
            </div>

            <div className="trip-field trip-description-field">
              <label htmlFor="activity-description">Description</label>
              <textarea
                id="activity-description"
                rows="4"
                value={f.description}
                onChange={set("description")}
                placeholder="Describe this attraction..."
              />
            </div>

            <div className="trip-field">
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(f.featured)}
                  onChange={set("featured")}
                />
                {" "}Featured activity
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
              disabled={saving || !destinations?.length}
            >
              {saving
                ? "Saving..."
                : f.id
                  ? "Save Changes"
                  : "＋ Add Activity"}
            </button>
          </div>
        </form>
      </section>

      <section className="trip-list-section">
        <div className="trip-list-heading">
          <div>
            <h2>All Activities</h2>
            <p>Review and update your attraction records.</p>
          </div>
          <span className="trip-list-total">
            {attractions?.length ?? 0} activities
          </span>
        </div>

        {!attractions || !destinations ? (
          <div className="trip-list-message">Loading activities...</div>
        ) : attractions.length === 0 ? (
          <div className="trip-list-message">
            <span className="trip-empty-icon">✦</span>
            <h3>No activities yet</h3>
            <p>Add your first attraction using the form above.</p>
          </div>
        ) : (
          <div className="trip-management-list">
            {attractions.map((activity) => (
              <article className="trip-management-card" key={activity.id}>
                <div className="trip-card-symbol">✦</div>

                <div className="trip-card-content">
                  <div className="trip-card-title-row">
                    <h3>{activity.name}</h3>
                    {activity.category && (
                      <span className="trip-card-type">
                        {activity.category}
                      </span>
                    )}
                  </div>

                  <div className="trip-card-location">
                    <span>⌖</span>
                    {destinationName(activity.destinationId)}
                  </div>

                  {activity.description && (
                    <p className="trip-card-description">
                      {activity.description}
                    </p>
                  )}

                  <div className="trip-card-details">
                    <span>
                      <strong>
                        {activity.entryFee ?? 0} {activity.currency || "CNY"}
                      </strong>{" "}
                      ticket
                    </span>
                    {activity.rating != null && (
                      <span>★ {activity.rating}</span>
                    )}
                    {activity.visitingDuration && (
                      <span>{activity.visitingDuration}</span>
                    )}
                    <span>{activity.active ? "Active" : "Inactive"}</span>
                    {activity.featured && <span>Featured</span>}
                  </div>
                </div>

                <div className="trip-card-actions">
                  <button
                    type="button"
                    className="trip-btn trip-btn-edit"
                    onClick={() => edit(activity)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="trip-btn trip-btn-delete"
                    onClick={() => remove(activity.id)}
                    disabled={deletingId === activity.id}
                  >
                    {deletingId === activity.id ? "Deleting..." : "Delete"}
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
