
import { createContext, useContext, useEffect, useState } from "react";
import { API } from "../services/api.js";
import { AuthContext } from "./AuthContext.jsx";

export const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useContext(AuthContext);

  const [wishlist, setWishlist] = useState([]);

  useEffect(() => {
    let active = true;

    const loadWishlist = async () => {
      if (!user) {
        setWishlist([]);
        return;
      }

      try {
        const data = await API.wishlist();

        if (active) {
          setWishlist(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Failed to load wishlist:", error);

        if (active) {
          setWishlist([]);
        }
      }
    };

    // Load Wishlist when the user logs in or changes.
    loadWishlist();

    // Refresh Wishlist whenever an item is added or removed.
    const handleWishlistUpdate = () => {
      loadWishlist();
    };

    window.addEventListener("wishlist-updated", handleWishlistUpdate);

    return () => {
      active = false;
      window.removeEventListener("wishlist-updated", handleWishlistUpdate);
    };
  }, [user]);

  const count = wishlist.length;

  return (
    <WishlistContext.Provider
      value={{ wishlist, setWishlist, count }}
    >
      {children}
    </WishlistContext.Provider>
  );
}
