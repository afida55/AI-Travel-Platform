
import { createContext, useContext, useEffect, useState } from "react";
import { store } from "../services/api.js";
import { AuthContext } from "./AuthContext.jsx";

export const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useContext(AuthContext);

  // Each account gets its own cart in browser storage.
  const cartKey = user?.name
    ? `cart_user_${user.name}`
    : "cart_guest";

  const [cart, _setCart] = useState(() => store.get(cartKey, []));

  // Load the correct cart whenever the logged-in account changes.
  useEffect(() => {
    _setCart(store.get(cartKey, []));
  }, [cartKey]);

  // Save cart updates to the current account's storage key.
  const setCart = (nextCart) => {
    _setCart((currentCart) => {
      const updatedCart =
        typeof nextCart === "function"
          ? nextCart(currentCart)
          : nextCart;

      store.set(cartKey, updatedCart);
      return updatedCart;
    });
  };

  // Add package or attraction to cart.
  const add = (newItem) => {
    setCart((currentCart) => {
      const existingIndex = currentCart.findIndex(
        (item) =>
          String(item.id) === String(newItem.id) &&
          String(item.type || "PACKAGE").toUpperCase() ===
            String(newItem.type || "PACKAGE").toUpperCase() &&
          item.date === newItem.date
      );

      if (existingIndex !== -1) {
        return currentCart.map((item, index) =>
          index === existingIndex
            ? {
                ...item,
                qty: Number(item.qty || 0) + Number(newItem.qty || 1),
              }
            : item
        );
      }

      return [...currentCart, newItem];
    });
  };

  const count = user
    ? cart.reduce(
        (total, item) => total + Number(item.qty || 0),
        0
      )
    : 0;

  return (
    <CartContext.Provider value={{ cart, setCart, add, count }}>
      {children}
    </CartContext.Provider>
  );
}
