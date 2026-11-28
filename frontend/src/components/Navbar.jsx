
import { useState, useEffect, useRef, useCallback } from "react";

import {
  House,
  MapPin,
  CalendarCheck,
  Heart,
  ShoppingCart,
  UserRound,
  LogIn,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Bell,
  LoaderCircle,
} from "lucide-react";

import { Link, NavLink, useNavigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth.js";
import { useCart } from "../hooks/useCart.js";
import { useWishlist } from "../hooks/useWishlist.js";
import { API } from "../services/api.js";

import "./Navbar.css";

export default function Navbar() {
  const { user, setUser, isAdmin } = useAuth();
  const { count } = useCart();
  const { count: wishlistCount } = useWishlist();

  const [menuOpen, setMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  const notificationRef = useRef(null);

  const navigate = useNavigate();

  // Count only notifications that are not marked as read.
  const unreadCount = notifications.filter(
    (notification) => notification.read === false
  ).length;

  const closeMenu = () => {
    setMenuOpen(false);
  };

  const handleLogoutClick = () => {
    closeMenu();
    setNotificationOpen(false);
    setShowLogoutModal(true);
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  const confirmLogout = () => {
    setUser(null);
    setNotifications([]);
    setNotificationOpen(false);
    setShowLogoutModal(false);
    navigate("/");
  };

  // Load notifications from the backend.
  const loadNotifications = useCallback(async (showLoading = false) => {
    if (!user) {
      setNotifications([]);
      return;
    }

    if (showLoading) {
      setNotificationLoading(true);
    }

    try {
      const notificationData = await API.notifications();

      const list = Array.isArray(notificationData)
        ? notificationData
        : [];

      setNotifications(list);
      setNotificationError("");
    } catch (error) {
      console.error("Unable to load notifications:", error);
      setNotificationError("Unable to load notifications.");
    } finally {
      if (showLoading) {
        setNotificationLoading(false);
      }
    }
  }, [user?.name, user?.token]);

  // Load notifications when the user logs in.
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setNotificationOpen(false);
      return;
    }

    loadNotifications(true);

    // Refresh every 30 seconds.
    const interval = setInterval(() => {
      loadNotifications(false);
    }, 30000);

    return () => clearInterval(interval);
  }, [user?.name, user?.token, loadNotifications]);

  // Close dropdown when clicking outside.
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setNotificationOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // Mark a notification as read.
  const handleNotificationClick = async (notification) => {
    if (notification.read === false) {
      try {
        await API.markNotificationAsRead(notification.id);
        // Update only the selected notification.
        // The unread badge recalculates automatically.
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id
              ? { ...item, read: true }
              : item
          )
        );

        setNotificationError("");
      } catch (error) {
        console.error("Unable to mark notification as read:", error);
        setNotificationError("Could not update this notification.");
        return;
      }
    }

    setNotificationOpen(false);

    // Booking-related notifications can take the user to bookings.
    if (
      notification.type === "BOOKING_CREATED" ||
      notification.type === "BOOKING_CANCELLED" ||
      notification.type === "PAYMENT_SUCCESSFUL" ||
      notification.type === "BOOKING_STATUS_UPDATED" ||
      notification.type === "TRAVEL_REMINDER"
    ) {
      navigate("/orders");
    }
  };

  const navItems = [
    {
      to: "/",
      label: "Home",
      icon: House,
      end: true,
    },
    {
      to: "/destinations",
      label: "Destinations",
      icon: MapPin,
    },
    {
      to: "/packages",
      label: "Packages",
      icon: ShoppingCart,
    },
    {
      to: "/map",
      label: "Explore Map",
      icon: MapPin,
    },
    {
      to: "/orders",
      label: "My bookings",
      icon: CalendarCheck,
    },
    {
      to: "/wishlist",
      label: "Wishlist",
      icon: Heart,
      wishlist: true,
    },
    {
      to: "/cart",
      label: "Cart",
      icon: ShoppingCart,
      cart: true,
    },
    {
      to: "/profile",
      label: "Profile",
      icon: UserRound,
    },
  ];

  return (
    <>
      <header className={`wanderly-navbar ${isAdmin ? "admin-navbar" : ""}`}>
        <div className="navbar-inner">

          {/* Brand */}
          <Link
            to="/"
            className="navbar-brand"
            onClick={closeMenu}
          >
            <span className="brand-icon">W</span>

            <span className="brand-text">
              <strong>Wanderly</strong>
              <small>Explore beyond limits</small>
            </span>
          </Link>

          {/* Mobile menu button */}
          <button
            className="mobile-menu-button"
            type="button"
            aria-label={
              menuOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          {/* Navigation */}
          <nav
            className={`navbar-links ${menuOpen ? "menu-open" : ""}`}
            aria-label="Main navigation"
          >
            {navItems.map(
              ({
                to,
                label,
                icon: Icon,
                end,
                cart,
                wishlist,
              }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={closeMenu}
                  className={cart ? "navbar-cart" : undefined}
                >
                  <Icon
                    size={18}
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />

                  <span>{label}</span>

                  {cart && count > 0 && (
                    <span
                      className="cart-badge"
                      aria-label={`${count} items in cart`}
                    >
                      {count}
                    </span>
                  )}

                  {wishlist && wishlistCount > 0 && (
                    <span
                      className="cart-badge"
                      aria-label={`${wishlistCount} items in wishlist`}
                    >
                      {wishlistCount}
                    </span>
                  )}
                </NavLink>
              )
            )}

            {/* Admin */}
            {isAdmin && (
              <NavLink
                to="/admin"
                onClick={closeMenu}
              >
                <ShieldCheck
                  size={18}
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
                <span>Admin</span>
              </NavLink>
            )}

            {/* Mobile account action */}
            <div className="navbar-mobile-account">
              {user ? (
                <button
                  type="button"
                  className="navbar-login"
                  onClick={handleLogoutClick}
                >
                  <LogOut size={17} aria-hidden="true" />
                  <span>Log out</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="navbar-login"
                  onClick={closeMenu}
                >
                  <LogIn size={17} aria-hidden="true" />
                  <span>Log in</span>
                </Link>
              )}
            </div>
          </nav>

          {/* Desktop notification bell */}
          {user && (
            <div
              className="notification-wrapper"
              ref={notificationRef}
            >
              <button
                type="button"
                className="notification-button"
                aria-label={`${unreadCount} unread notifications`}
                aria-expanded={notificationOpen}
                onClick={() => {
                  const willOpen = !notificationOpen;
                  setNotificationOpen(willOpen);

                  if (willOpen) {
                    loadNotifications(true);
                  }
                }}
              >
                <Bell size={21} />

                {unreadCount > 0 && (
                  <span className="notification-badge">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <div>
                      <h3>Notifications</h3>
                      <span>{unreadCount} unread</span>
                    </div>

                    <button
                      type="button"
                      className="notification-refresh"
                      onClick={() => loadNotifications(true)}
                      aria-label="Refresh notifications"
                    >
                      ↻
                    </button>
                  </div>

                  {notificationLoading ? (
                    <div className="notification-message">
                      <LoaderCircle
                        className="notification-spinner"
                        size={22}
                      />
                      <span>Loading notifications...</span>
                    </div>
                  ) : notificationError && notifications.length === 0 ? (
                    <div className="notification-message notification-error">
                      {notificationError}
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="notification-empty">
                      <Bell size={30} />
                      <strong>No notifications yet</strong>
                      <span>
                        Your booking updates and travel reminders will appear here.
                      </span>
                    </div>
                  ) : (
                    <div className="notification-list">
                      {notifications.map((notification) => (
                        <button
                          type="button"
                          key={notification.id}
                          className={`notification-item ${
                            notification.read ? "is-read" : "is-unread"
                          }`}
                          onClick={() =>
                            handleNotificationClick(notification)
                          }
                        >
                          <span className="notification-item-icon">
                            <Bell size={17} />
                          </span>

                          <span className="notification-item-content">
                            <strong>{notification.title}</strong>

                            <span>{notification.message}</span>

                            <small>
                              {notification.createdAt
                                ? new Date(
                                    notification.createdAt
                                  ).toLocaleString()
                                : ""}
                            </small>
                          </span>

                          {!notification.read && (
                            <span
                              className="notification-unread-dot"
                              aria-label="Unread"
                            />
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="notification-footer">
                    <button
                      type="button"
                      onClick={() => loadNotifications(true)}
                    >
                      Refresh notifications
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Desktop account action */}
          <div className="navbar-account">
            {user ? (
              <button
                type="button"
                className="navbar-login"
                onClick={handleLogoutClick}
              >
                <LogOut size={17} aria-hidden="true" />
                <span>Log out</span>
              </button>
            ) : (
              <Link
                to="/login"
                className="navbar-login"
              >
                <LogIn size={17} aria-hidden="true" />
                <span>Log in</span>
                <span aria-hidden="true">→</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Logout confirmation modal */}
      {showLogoutModal && (
        <div
          className="logout-modal-overlay"
          onClick={cancelLogout}
        >
          <div
            className="logout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="logout-modal-icon">
              <LogOut size={24} strokeWidth={1.8} />
            </div>

            <h2 id="logout-title">Log out?</h2>

            <p>
              Are you sure you want to log out
              of your Wanderly account?
            </p>

            <div className="logout-modal-actions">
              <button
                type="button"
                className="logout-cancel-button"
                onClick={cancelLogout}
              >
                Cancel
              </button>

              <button
                type="button"
                className="logout-confirm-button"
                onClick={confirmLogout}
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
