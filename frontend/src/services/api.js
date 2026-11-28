import { PACKAGES } from "./data.js";

// Connect to the real Spring Boot backend.
export const CFG = {
  MOCK: false,
  BASE: "http://localhost:8080/api",
};

// Local storage helper.
export const store = {
  get(k, d) {
    try {
      const v = JSON.parse(localStorage.getItem(k));
      return v ?? d;
    } catch {
      return d;
    }
  },

  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      // Ignore localStorage errors.
    }
  },
};

export const authStore = {
  get(k, d) {
    for (const storage of [sessionStorage, localStorage]) {
      try {
        const value = JSON.parse(storage.getItem(k));
        if (value !== null) return value;
      } catch {
        // Continue to the other storage area.
      }
    }

    return d;
  },

  set(k, value, rememberMe = this.isPersistent()) {
    const target = rememberMe ? localStorage : sessionStorage;
    const other = rememberMe ? sessionStorage : localStorage;

    try {
      if (value === null || value === undefined) {
        target.removeItem(k);
        other.removeItem(k);
      } else {
        target.setItem(k, JSON.stringify(value));
        other.removeItem(k);
      }
    } catch (error) {
      throw new Error(`Unable to save authentication state: ${error.message}`);
    }
  },

  isPersistent() {
    try {
      return localStorage.getItem("user") !== null ||
        localStorage.getItem("token") !== null;
    } catch {
      return false;
    }
  },

  clear() {
    for (const storage of [sessionStorage, localStorage]) {
      storage.removeItem("user");
      storage.removeItem("token");
    }
  },
};

// Local catalog is used only when MOCK is true.
const catalog = () => store.get("catalog", PACKAGES);

// Shared HTTP request helper.
async function http(path, opt = {}) {
  const token = authStore.get("token", null);
  console.log("JWT present:", Boolean(token));

  const response = await fetch(CFG.BASE + path, {
    ...opt,
    headers: {
      "Content-Type": "application/json",
      ...(token
        ? { Authorization: "Bearer " + token }
        : {}),
      ...(opt.headers || {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const error = await response.json();

      message =
        error.message ||
        error.error ||
        message;
    } catch {
      // The response may not contain JSON.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();

  return text ? JSON.parse(text) : null;
}


export const API = {
  // ===========================
  // DESTINATIONS
  // ===========================

  async destinations() {
    if (!CFG.MOCK) {
      return http("/destinations");
    }

    return [];
  },

  async featuredDestinations() {
    if (!CFG.MOCK) {
      return http("/destinations/featured");
    }

    return [];
  },

  // ===========================
  // ATTRACTIONS
  // ===========================

  async attractions(destinationId) {
    if (!CFG.MOCK) {
      return http(
        "/attractions/destination/" +
          encodeURIComponent(destinationId)
      );
    }

    return [];
  },

  async featuredAttractions(destinationId) {
    if (!CFG.MOCK) {
      return http(
        "/attractions/destination/" +
          encodeURIComponent(destinationId) +
          "/featured"
      );
    }

    return [];
  },

  // ===========================
  // PACKAGES
  // ===========================

  async packages(q = {}) {
    if (!CFG.MOCK) {
      const params = new URLSearchParams();

      if (q.q) {
        params.set("q", q.q);
      }

      if (q.type) {
        params.set("type", q.type);
      }

      if (q.destinationId) {
        params.set("destinationId", q.destinationId);
      }

      const query = params.toString();

      return http(
        "/packages" +
          (query ? "?" + query : "")
      );
    }

    const search = (q.q || "").toLowerCase();

    return catalog().filter(
      (p) =>
        (!q.type || p.type === q.type) &&
        (!search ||
          (
            p.title +
            " " +
            p.city +
            " " +
            (p.tags || []).join(" ")
          )
            .toLowerCase()
            .includes(search))
    );
  },


  // ===========================
  // SINGLE PACKAGE
  // ===========================

  async package(id) {
    if (!CFG.MOCK) {
      return http("/packages/" + encodeURIComponent(id));
    }

    return catalog().find((p) => p.id == id);
  },

  async attraction(id) {
    if (!CFG.MOCK) {
      return http("/attractions/" + encodeURIComponent(id));
    }

    return null;
  },


  // ===========================
  // AI TRIP PLANNER
  // ===========================

  async plan(request) {
    if (!CFG.MOCK) {
      return http("/ai/plan", {
        method: "POST",
        body: JSON.stringify(request),
      });
    }

    const low = `${request.destination} ${(request.interests || []).join(" ")} ${request.request || ""}`.toLowerCase();
    const pool = catalog()
      .filter(
        (pkg) =>
          pkg.city?.toLowerCase() === request.destination.trim().toLowerCase() &&
          Number(pkg.days) > 0 &&
          Number(pkg.days) <= Number(request.days) &&
          Number(pkg.price) <= Number(request.budget)
      )
      .sort((a, b) => {
        const score = (pkg) =>
          (pkg.tags || []).filter((tag) =>
            low.includes(String(tag).toLowerCase())
          ).length;
        return score(b) - score(a) || b.rating - a.rating;
      });
    const items = [];
    let total = 0;
    let nextDay = 1;
    for (const p of pool) {
      if (items.length >= request.days ||
          nextDay + Number(p.days) - 1 > request.days ||
          total + Number(p.price) > request.budget) {
        continue;
      }

      items.push({
        day: nextDay,
        pkg: p,
      });
      total += Number(p.price);
      nextDay += Number(p.days);
    }

    return {
      source: "FALLBACK",
      destination: request.destination.trim(),
      days: Number(request.days),
      budget: Number(request.budget),
      summary: "Catalog-based suggestions matched to your trip details.",
      total,
      items,
    };
  },
       // ===========================
       // SAVED AI ITINERARIES
       // ===========================

       async myItineraries() {
         return http("/itineraries");
       },

       async myItinerary(id) {
         return http(`/itineraries/${encodeURIComponent(id)}`);
       },

     // ===========================
     // AI CHATBOT
     // ===========================

     async chat(message, history = []) {
       if (!CFG.MOCK) {
         return http("/ai/chat", {
           method: "POST",
           body: JSON.stringify({
             message,
             history,
           }),
         });
       }

       return {
         reply: "I'm Wanderly's travel assistant. Ask me about destinations, attractions, or travel packages!",
         provider: "MOCK",
       };
     },


  // ===========================
  // LOGIN
  // ===========================

async googleLogin(idToken) {
  const response = await fetch(CFG.BASE + "/auth/google", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ idToken }),
  });

  const responseText = await response.text();

  console.log("Google login HTTP status:", response.status);
  console.log("Google login backend response:", responseText);

  let result = {};

  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    result = { message: responseText };
  }

  if (!response.ok) {
    throw new Error(
      result.message ||
      result.error ||
      `Google sign-in failed (${response.status})`
    );
  }

  return result;
},


  async login(name, pw) {
    if (!CFG.MOCK) {
      const response =
        await http("/auth/login", {
          method: "POST",

          body: JSON.stringify({
            name,
            pw,
          }),
        });

      return response;
    }

    if (!name || !pw) {
      throw new Error(
        "Enter a username and password"
      );
    }

    const role =
      name.toLowerCase() === "admin"
        ? "ADMIN"
        : "USER";

    const users =
      store.get("users", []);

    const existingUser =
      users.find(
        (u) => u.name === name
      );

    if (!existingUser) {
      store.set("users", [
        ...users,

        {
          name,
          role,
        },
      ]);
    }

    return (
      existingUser || {
        name,
        role,
      }
    );
  },


  // ===========================
  // REGISTER
  // ===========================

  async register(
    name,
    email,
    pw
  ) {
    if (!CFG.MOCK) {
      return http(
        "/auth/register",
        {
          method: "POST",

          body: JSON.stringify({
            name,
            email,
            pw,
          }),
        }
      );
    }

    if (!name || !pw) {
      throw new Error(
        "Enter a username and password"
      );
    }

    const users =
      store.get("users", []);

    if (
      users.some(
        (u) => u.name === name
      )
    ) {
      throw new Error(
        "Username already taken"
      );
    }

    store.set("users", [
      ...users,

      {
        name,
        email,
        role: "USER",
      },
    ]);

    return {
      name,
      email,
      role: "USER",
    };
  },

    // ===========================
    // USER PROFILE
    // ===========================

    async profile() {
      return http("/auth/profile");
    },

    async updateProfile(payload) {
      return http("/auth/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async uploadProfilePhoto(file) {
      const token = authStore.get("token", null);
      const formData = new FormData();

      formData.append("file", file);

      const response = await fetch(
        CFG.BASE + "/auth/profile/photo",
        {
          method: "POST",
          headers: {
            ...(token
              ? { Authorization: "Bearer " + token }
              : {}),
          },
          body: formData,
        }
      );

      if (!response.ok) {
        let message = `Upload failed (${response.status})`;

        try {
          const error = await response.json();
          message = error.message || error.error || message;
        } catch {
          // Response may not contain JSON.
        }

        throw new Error(message);
      }

      return response.json();
    },

  // ===========================
  // PASSWORD RESET
  // ===========================

  async forgotPassword(email) {
    return http("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(token, newPassword) {
    return http("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({
        token,
        newPassword,
      }),
    });
  },



  // ===========================
  // CREATE ORDER
  // ===========================

  async createOrder(items, contact) {
    return http("/orders", {
      method: "POST",
      body: JSON.stringify({ items, contact }),
    });
  },

  async updateOrder(id, items) {
    return http(`/orders/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ items }),
    });
  },

  async processPayment(bookingId, paymentMethod, simulateFailure = false) {
    return http(`/payments/${bookingId}`, {
      method: "POST",
      body: JSON.stringify({
        paymentMethod,
        simulateFailure,
      }),
    });
  },


  // ===========================
  // ORDERS
  // ===========================

  async orders() {
    return http("/orders");
  },

  // ===========================
  // DIGITAL VOUCHERS
  // ===========================

  async myVouchers() {
    return http("/vouchers");
  },

  async allVouchers() {
    return http("/admin/vouchers");
  },

  async verifyVoucher(code) {
    return http("/admin/vouchers/verify", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
  },

  // ===========================
  // NOTIFICATIONS
  // ===========================

  async notifications() {
    return http("/notifications");
  },

  async unreadNotificationCount() {
    return http("/notifications/unread-count");
  },

  async markNotificationAsRead(id) {
    return http(
      `/notifications/${encodeURIComponent(id)}/read`,
      {
        method: "PATCH",
      }
    );
  },
  // ===========================
  // WISHLIST
  // ===========================

  async wishlist() {
    if (!CFG.MOCK) {
      return http("/wishlist");
    }

    return store.get(
      "wishlist",
      []
    );
  },


  async addWishlist(
    packageId
  ) {
    if (!CFG.MOCK) {
      return http(
        "/wishlist/" +
          encodeURIComponent(
            packageId
          ),
        {
          method: "POST",
        }
      );
    }

    const current =
      store.get(
        "wishlist",
        []
      );

    if (
      current.some(
        (item) =>
          item.id == packageId
      )
    ) {
      return current;
    }

    const pkg =
      catalog().find(
        (item) =>
          item.id == packageId
      );

    if (!pkg) {
      throw new Error(
        "Package not found"
      );
    }

    const updated = [
      ...current,
      pkg,
    ];

    store.set(
      "wishlist",
      updated
    );

    return updated;
  },


  async removeWishlist(
    packageId
  ) {
    if (!CFG.MOCK) {
      return http(
        "/wishlist/" +
          encodeURIComponent(
            packageId
          ),
        {
          method: "DELETE",
        }
      );
    }

    const updated =
      store
        .get(
          "wishlist",
          []
        )
        .filter(
          (item) =>
            item.id != packageId
        );

    store.set(
      "wishlist",
      updated
    );

    return updated;
  },


  // Add attraction to Wishlist
  async addAttractionWishlist(attractionId) {
    return http(
      "/wishlist/attractions/" +
        encodeURIComponent(attractionId),
      { method: "POST" }
    );
  },

  // Remove attraction from Wishlist
  async removeAttractionWishlist(attractionId) {
    return http(
      "/wishlist/attractions/" +
        encodeURIComponent(attractionId),
      { method: "DELETE" }
    );
  },

  // ===========================
  // CANCEL ORDER
  // ===========================

  async cancel(id) {
    return http(
      "/orders/" +
        encodeURIComponent(id) +
        "/cancel",
      { method: "POST" }
    );
  },


  // ===========================
  // ADMIN - SAVE TRIP
  // ===========================

  async saveTrip(p) {
    if (!CFG.MOCK) {
      return http(
        p.id
          ? "/admin/packages/" +
            encodeURIComponent(
              p.id
            )
          : "/admin/packages",
        {
          method: p.id
            ? "PUT"
            : "POST",

          body: JSON.stringify(p),
        }
      );
    }

    const current =
      catalog();

    if (p.id) {
      store.set(
        "catalog",

        current.map((x) =>
          x.id === p.id
            ? {
                ...x,
                ...p,
              }
            : x
        )
      );
    } else {
      store.set(
        "catalog",

        [
          ...current,

          {
            tags: [],

            rating: 4.5,

            hue:
              Math.floor(
                Math.random() *
                  360
              ),

            ...p,

            id:
              Math.max(
                0,
                ...current.map(
                  (x) => x.id
                )
              ) + 1,
          },
        ]
      );
    }
  },


  // ===========================
  // ADMIN - DELETE TRIP
  // ===========================

  async deleteTrip(id) {
    if (!CFG.MOCK) {
      return http(
        "/admin/packages/" +
          encodeURIComponent(id),
        {
          method: "DELETE",
        }
      );
    }

    store.set(
      "catalog",

      catalog().filter(
        (x) => x.id !== id
      )
    );
  },


  // ===========================
  // ADMIN - STATISTICS
  // ===========================

  adminPayments: () => http("/admin/payments"),
  async adminStats() {
    if (!CFG.MOCK) {
      return http(
        "/admin/stats"
      );
    }

    const orders =
      store.get(
        "orders",
        []
      );

    return {
      trips:
        catalog().length,

      orders:
        orders.length,

      users:
        store.get(
          "users",
          []
        ).length,

      revenue:
        orders
          .filter(
            (o) =>
              o.status !==
              "Cancelled"
          )
          .reduce(
            (sum, o) =>
              sum + o.total,
            0
          ),
    };
  },


  // ===========================
  // ADMIN - ALL ORDERS
  // ===========================

  async allOrders() {
    if (!CFG.MOCK) {
      return http(
        "/admin/orders"
      );
    }

    return store.get(
      "orders",
      []
    );
  },


  // ===========================
  // ADMIN - ORDER STATUS
  // ===========================

  async setOrderStatus(
    id,
    status
  ) {
    if (!CFG.MOCK) {
      return http(
        "/admin/orders/" +
          encodeURIComponent(id) +
          "/status",
        {
          method: "PUT",

          body: JSON.stringify({
            status,
          }),
        }
      );
    }

    store.set(
      "orders",

      store
        .get("orders", [])
        .map((o) =>
          o.id === id
            ? {
                ...o,
                status,
              }
            : o
        )
    );
  },



  // ===========================
  // ADMIN - USERS
  // ===========================

  async users() {
    if (!CFG.MOCK) {
      return http("/admin/users");
    }

    return store.get("users", []);
  },

  async setUserRole(id, role) {
    if (!CFG.MOCK) {
      return http(
        "/admin/users/" + encodeURIComponent(id) + "/role",
        {
          method: "PUT",
          body: JSON.stringify({ role }),
        }
      );
    }

    const users = store.get("users", []);

    store.set(
      "users",
      users.map((user) =>
        user.id === id ? { ...user, role } : user
      )
    );
  },

  // ===========================
  // ADMIN - DESTINATIONS
  // ===========================

  async adminDestinations() {
    return http("/admin/destinations");
  },

  async saveDestination(data) {
    return http(
      data.id
        ? "/admin/destinations/" + encodeURIComponent(data.id)
        : "/admin/destinations",
      {
        method: data.id ? "PUT" : "POST",
        body: JSON.stringify(data),
      }
    );
  },

  async deleteDestination(id) {
    return http(
      "/admin/destinations/" + encodeURIComponent(id),
      { method: "DELETE" }
    );
  },

  // ===========================
  // ADMIN - ATTRACTIONS
  // ===========================

  async adminAttractions() {
    return http("/admin/attractions");
  },

  async saveAttraction(data) {
    return http(
      data.id
        ? "/admin/attractions/" + encodeURIComponent(data.id)
        : "/admin/attractions",
      {
        method: data.id ? "PUT" : "POST",
        body: JSON.stringify(data),
      }
    );
  },

  async deleteAttraction(id) {
    return http(
      "/admin/attractions/" + encodeURIComponent(id),
      { method: "DELETE" }
    );
  },
};
