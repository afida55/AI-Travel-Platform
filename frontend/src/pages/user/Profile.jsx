
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Camera,
  CheckCircle2,
  Heart,
  ImagePlus,
  LogOut,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";

import { API } from "../../services/api.js";
import { useAuth } from "../../hooks/useAuth.js";
import "./Profile.css";

const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  profilePhoto: "",
};

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const formatDate = (value) => {
  if (!value) return "Not provided";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not provided";

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const money = (value) =>
  `¥${Number(value || 0).toLocaleString()}`;

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load profile, bookings and wishlist.
  const loadDashboard = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      API.profile(),
      API.orders(),
      API.wishlist(),
    ]);

    if (results[0].status === "fulfilled") {
      const data = results[0].value;

      setProfile(data);

      setForm({
        firstName: data.firstName || "",
        lastName: data.lastName || "",
        email: data.email || "",
        phone: data.phone || "",
        dateOfBirth: data.dateOfBirth || "",
        profilePhoto: data.profilePhoto || "",
      });
    } else {
      setError(
        results[0].reason?.message ||
          "Could not load your profile."
      );
    }

    setOrders(
      results[1].status === "fulfilled" &&
        Array.isArray(results[1].value)
        ? results[1].value
        : []
    );

    setWishlist(
      results[2].status === "fulfilled" &&
        Array.isArray(results[2].value)
        ? results[2].value
        : []
    );

    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Clean up temporary preview URLs.
  useEffect(() => {
    return () => {
      if (photoPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  // Display name.
  const displayName = useMemo(() => {
    const fullName = [profile?.firstName, profile?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();

    return fullName || profile?.name || user?.name || "Traveler";
  }, [profile, user]);

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const recentOrders = orders.slice(0, 4);

  // Logout.
  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // Validate and upload profile photo immediately.
  const handleImmediatePhotoUpload = async (event) => {
    const file = event.target.files?.[0];

    // Allow selecting the same image again.
    event.target.value = "";

    if (!file) return;

    setError("");
    setSuccess("");

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setError("Image must be 5 MB or smaller.");
      return;
    }

    try {
      setSaving(true);

      const updated = await API.uploadProfilePhoto(file);

      setProfile(updated);

      setForm((previous) => ({
        ...previous,
        profilePhoto: updated.profilePhoto || "",
      }));

      setSuccess("Profile picture updated successfully.");
    } catch (err) {
      setError(
        err.message || "Could not update profile picture."
      );
    } finally {
      setSaving(false);
    }
  };

  // Select photo inside Edit Profile modal.
  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    setError("");
    setSuccess("");

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setError("Your image must be 5 MB or smaller.");
      return;
    }

    const preview = URL.createObjectURL(file);

    setSelectedPhoto(file);
    setPhotoPreview(preview);
  };

  const resetPhotoSelection = () => {
    setSelectedPhoto(null);
    setPhotoPreview("");
  };

  // Save profile details.
  const handleSave = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      let updatedPhotoUrl = form.profilePhoto;

      if (selectedPhoto) {
        const uploaded = await API.uploadProfilePhoto(selectedPhoto);
        updatedPhotoUrl = uploaded.profilePhoto || "";
      }

      const updated = await API.updateProfile({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        dateOfBirth: form.dateOfBirth || null,
        profilePhoto: updatedPhotoUrl,
      });

      setProfile(updated);

      setForm({
        firstName: updated.firstName || "",
        lastName: updated.lastName || "",
        email: updated.email || "",
        phone: updated.phone || "",
        dateOfBirth: updated.dateOfBirth || "",
        profilePhoto: updated.profilePhoto || "",
      });

      setUser({
        ...user,
        name: updated.name,
        email: updated.email,
        role: updated.role,
      });

      resetPhotoSelection();
      setEditing(false);
      setSuccess("Your profile has been updated.");
    } catch (err) {
      setError(
        err.message || "Unable to save your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemovePhoto = () => {
    setSelectedPhoto(null);
    setPhotoPreview("");
    setForm((previous) => ({
      ...previous,
      profilePhoto: "",
    }));
  };

  // Cancel profile editing.
  const cancelEditing = () => {
    setForm({
      firstName: profile?.firstName || "",
      lastName: profile?.lastName || "",
      email: profile?.email || "",
      phone: profile?.phone || "",
      dateOfBirth: profile?.dateOfBirth || "",
      profilePhoto: profile?.profilePhoto || "",
    });

    resetPhotoSelection();
    setEditing(false);
    setError("");
  };

  // Not logged in.
  if (!user) {
    return (
      <main className="profile-page">
        <section className="profile-empty">
          <div className="profile-empty-icon">
            <UserRound size={30} />
          </div>

          <span className="profile-eyebrow">
            WANDERLY ACCOUNT
          </span>

          <h1>Your journey starts here.</h1>

          <p>
            Sign in to view your profile, bookings, and saved trips.
          </p>

          <button
            type="button"
            className="profile-primary-button"
            onClick={() => navigate("/login")}
          >
            Sign in <ArrowRight size={16} />
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="profile-page">
      <div className="profile-container">

        {/* Welcome header */}
        <header className="profile-welcome">
          <div>
            <span className="profile-eyebrow">
              YOUR WANDERLY ACCOUNT
            </span>

            <h1>
              Welcome back, <em>{displayName.split(" ")[0]}</em>.
            </h1>

            <p>
              Your journeys, saved places, and account details —
              all in one place.
            </p>
          </div>

          <button
            type="button"
            className="profile-logout-button"
            onClick={handleLogout}
          >
            <LogOut size={16} /> Log out
          </button>
        </header>

        {/* Alerts */}
        {error && (
          <div
            className="profile-alert profile-alert-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            className="profile-alert profile-alert-success"
            role="status"
          >
            {success}
          </div>
        )}

        {loading ? (
          <div className="profile-loading">
            Loading your Wanderly dashboard…
          </div>
        ) : (
          <div className="profile-layout">

            <div className="profile-main-column">

              {/* Profile identity */}
              <section className="profile-card profile-identity-card">
                <div className="profile-identity">

                  {/* Profile image with camera button */}
                  <div className="profile-picture-wrapper">
                    {profile?.profilePhoto ? (
                      <img
                        className="profile-photo"
                        src={profile.profilePhoto}
                        alt={`${displayName} profile`}
                      />
                    ) : (
                      <div className="profile-avatar">
                        {initials || <UserRound />}
                      </div>
                    )}

                    <label
                      className="profile-picture-edit"
                      title="Change profile picture"
                      aria-label="Change profile picture"
                    >
                      {saving ? (
                        <span className="profile-photo-spinner" />
                      ) : (
                        <Camera size={17} />
                      )}

                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImmediatePhotoUpload}
                        disabled={saving}
                      />
                    </label>
                  </div>

                  <div className="profile-identity-info">
                    <div className="profile-name-line">
                      <h2>{displayName}</h2>

                      <span className="profile-verified">
                        <ShieldCheck size={14} />
                        Wanderly member
                      </span>
                    </div>

                    <p>
                      {profile?.email ||
                        user.email ||
                        "No email provided"}
                    </p>

                    <span className="profile-member-date">
                      Member since {formatDate(profile?.createdAt)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="profile-outline-button"
                  onClick={() => {
                    setError("");
                    setSuccess("");
                    setEditing(true);
                  }}
                >
                  <Pencil size={15} /> Edit profile
                </button>
              </section>

              {/* Statistics */}
              <section className="profile-stats">
                <article className="profile-stat-card">
                  <div className="profile-stat-icon">
                    <Package size={20} />
                  </div>

                  <div>
                    <span>My bookings</span>
                    <strong>{orders.length}</strong>

                    <Link to="/orders">
                      View bookings <ArrowRight size={13} />
                    </Link>
                  </div>
                </article>

                <article className="profile-stat-card">
                  <div className="profile-stat-icon">
                    <Heart size={20} />
                  </div>

                  <div>
                    <span>Saved trips</span>
                    <strong>{wishlist.length}</strong>

                    <Link to="/wishlist">
                      View wishlist <ArrowRight size={13} />
                    </Link>
                  </div>
                </article>
              </section>

              {/* Recent bookings */}
              <section className="profile-card profile-section-card">
                <div className="profile-section-heading">
                  <div>
                    <span className="profile-eyebrow">
                      YOUR TRAVEL HISTORY
                    </span>
                    <h2>Recent bookings</h2>
                  </div>

                  <Link
                    to="/orders"
                    className="profile-text-link"
                  >
                    View all <ArrowRight size={14} />
                  </Link>
                </div>

                {recentOrders.length ? (
                  <div className="profile-order-list">
                    {recentOrders.map((order) => (
                      <article
                        className="profile-order"
                        key={order.id}
                      >
                        <div className="profile-order-icon">
                          <MapPin size={19} />
                        </div>

                        <div className="profile-order-info">
                          <strong>Booking #{order.id}</strong>

                          <span>
                            {order.items?.length || 0} item(s) ·{" "}
                            {formatDate(order.date)}
                          </span>
                        </div>

                        <div className="profile-order-end">
                          <span
                            className={`profile-status status-${String(
                              order.status || ""
                            ).toLowerCase()}`}
                          >
                            {order.status || "Pending"}
                          </span>

                          <strong>{money(order.total)}</strong>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="profile-section-empty">
                    <Package size={25} />
                    <strong>No bookings yet</strong>

                    <p>
                      Your next adventure is waiting to be planned.
                    </p>

                    <Link to="/packages">
                      Explore trips <ArrowRight size={14} />
                    </Link>
                  </div>
                )}
              </section>

              {/* Saved places */}
              <section className="profile-card profile-section-card">
                <div className="profile-section-heading">
                  <div>
                    <span className="profile-eyebrow">
                      YOUR SHORTLIST
                    </span>
                    <h2>Saved places</h2>
                  </div>

                  <Link
                    to="/wishlist"
                    className="profile-text-link"
                  >
                    View wishlist <ArrowRight size={14} />
                  </Link>
                </div>

                {wishlist.length ? (
                  <div className="profile-saved-list">
                    {wishlist.slice(0, 4).map((item) => (
                      <article
                        className="profile-saved-item"
                        key={`${item.itemType || "item"}-${item.id}`}
                      >
                        {item.img ? (
                          <img src={item.img} alt="" />
                        ) : (
                          <div className="profile-saved-placeholder">
                            <MapPin size={20} />
                          </div>
                        )}

                        <div>
                          <strong>
                            {item.title ||
                              item.name ||
                              "Saved travel item"}
                          </strong>

                          <span>
                            {item.city ||
                              item.category ||
                              item.type ||
                              "Wanderly wishlist"}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="profile-section-empty">
                    <Heart size={25} />
                    <strong>Your wishlist is empty</strong>

                    <p>
                      Save destinations and experiences you would love
                      to visit.
                    </p>

                    <Link to="/packages">
                      Discover destinations <ArrowRight size={14} />
                    </Link>
                  </div>
                )}
              </section>
            </div>

            {/* Personal information sidebar */}
            <aside className="profile-side-column">
              <section className="profile-card profile-details-card">
                <div className="profile-section-heading">
                  <div>
                    <span className="profile-eyebrow">
                      ACCOUNT DETAILS
                    </span>
                    <h2>Personal information</h2>
                  </div>

                  <button
                    type="button"
                    className="profile-icon-button"
                    aria-label="Edit profile"
                    onClick={() => {
                      setError("");
                      setSuccess("");
                      setEditing(true);
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                </div>

                <div className="profile-detail-row">
                  <UserRound size={17} />
                  <div>
                    <span>Username</span>
                    <strong>{profile?.name || user.name}</strong>
                  </div>
                </div>

                <div className="profile-detail-row">
                  <Mail size={17} />
                  <div>
                    <span>Email</span>
                    <strong>
                      {profile?.email || "Not provided"}
                    </strong>
                  </div>
                </div>

                <div className="profile-detail-row">
                  <Phone size={17} />
                  <div>
                    <span>Phone</span>
                    <strong>
                      {profile?.phone || "Not provided"}
                    </strong>
                  </div>
                </div>

                <div className="profile-detail-row">
                  <CalendarDays size={17} />
                  <div>
                    <span>Date of birth</span>
                    <strong>
                      {formatDate(profile?.dateOfBirth)}
                    </strong>
                  </div>
                </div>

                <div className="profile-detail-row">
                  <ShieldCheck size={17} />
                  <div>
                    <span>Account type</span>
                    <strong>
                      {profile?.role === "ADMIN"
                        ? "Administrator"
                        : "Traveler"}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="profile-primary-button profile-full-button"
                  onClick={() => {
                    setError("");
                    setSuccess("");
                    setEditing(true);
                  }}
                >
                  Edit personal details <ArrowRight size={15} />
                </button>
              </section>

              {/* Inspiration */}
              <section className="profile-travel-note">
                <span>✦ A LITTLE INSPIRATION</span>
                <h3>The world is waiting.</h3>
                <p>Find a place that feels like nowhere else.</p>

                <Link to="/packages">
                  Explore journeys <ArrowRight size={14} />
                </Link>
              </section>
            </aside>
          </div>
        )}
      </div>

      {/* Edit profile modal */}
      {editing && (
        <div
          className="profile-modal-backdrop"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              cancelEditing();
            }
          }}
        >
          <section
            className="profile-edit-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-edit-title"
          >
            <div className="profile-modal-heading">
              <div>
                <span className="profile-eyebrow">
                  YOUR ACCOUNT
                </span>

                <h2 id="profile-edit-title">
                  Edit your profile
                </h2>

                <p>
                  Keep your traveler information up to date.
                </p>
              </div>

              <button
                type="button"
                className="profile-icon-button"
                onClick={cancelEditing}
                disabled={saving}
                aria-label="Close edit profile"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="profile-form-grid">
                <label>
                  First name
                  <input
                    value={form.firstName}
                    maxLength={50}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        firstName: e.target.value,
                      })
                    }
                    placeholder="First name"
                  />
                </label>

                <label>
                  Last name
                  <input
                    value={form.lastName}
                    maxLength={50}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        lastName: e.target.value,
                      })
                    }
                    placeholder="Last name"
                  />
                </label>

                <label className="profile-form-full">
                  Username
                  <input
                    value={profile?.name || user.name || ""}
                    disabled
                  />
                  <small>
                    Username cannot be changed in this form.
                  </small>
                </label>

                <label className="profile-form-full">
                  Email address
                  <input
                    type="email"
                    value={form.email}
                    maxLength={255}
                    required
                    onChange={(e) =>
                      setForm({
                        ...form,
                        email: e.target.value,
                      })
                    }
                    placeholder="you@example.com"
                  />
                </label>

                <label>
                  Phone number
                  <input
                    type="tel"
                    value={form.phone}
                    maxLength={30}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        phone: e.target.value,
                      })
                    }
                    placeholder="Phone number"
                  />
                </label>

                <label>
                  Date of birth
                  <input
                    type="date"
                    value={form.dateOfBirth || ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        dateOfBirth: e.target.value,
                      })
                    }
                  />
                </label>

                {/* Optional photo picker inside edit modal */}
                <div className="profile-photo-upload">
                  {photoPreview || form.profilePhoto ? (
                    <img
                      className="profile-photo-preview"
                      src={photoPreview || form.profilePhoto}
                      alt="Profile photo preview"
                    />
                  ) : (
                    <div className="profile-photo-placeholder">
                      <UserRound size={30} />
                    </div>
                  )}

                  <div className="profile-photo-upload-content">
                    <strong>Profile photo</strong>

                    <p>
                      Choose a photo from your device.
                      JPG, PNG or WEBP · Maximum 5 MB.
                    </p>

                    <label
                      className="profile-photo-upload-button"
                      htmlFor="profile-photo-file"
                    >
                      <ImagePlus size={15} />
                      {selectedPhoto
                        ? "Choose another photo"
                        : "Choose photo"}
                    </label>

                    <input
                      id="profile-photo-file"
                      className="profile-photo-file-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handlePhotoChange}
                      disabled={saving}
                    />

                    {selectedPhoto && (
                      <span className="profile-photo-file-name">
                        {selectedPhoto.name}
                      </span>
                    )}

                    {(selectedPhoto || photoPreview || form.profilePhoto) && (
                      <button
                        type="button"
                        className="profile-photo-remove-button"
                        onClick={handleRemovePhoto}
                        disabled={saving}
                      >
                        <X size={13} />
                        Remove photo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="profile-modal-actions">
                <button
                  type="button"
                  className="profile-cancel-button"
                  onClick={cancelEditing}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="profile-primary-button"
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Save changes"}

                  {!saving && <CheckCircle2 size={16} />}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
