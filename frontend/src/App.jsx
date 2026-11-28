
import { HashRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayout.jsx";
import AdminLayout from "./layouts/AdminLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import ScrollToTop from "./components/ScrollToTop.jsx";
import AuthPrompt from "./components/AuthPrompt.jsx";

// User pages
import Home from "./pages/user/Home.jsx";
import Packages from "./pages/user/Packages.jsx";
import Destinations from "./pages/user/Destinations.jsx";
import Detail from "./pages/user/Detail.jsx";
import Cart from "./pages/user/Cart.jsx";
import Checkout from "./pages/user/Checkout.jsx";
import Orders from "./pages/user/Orders.jsx";
import Profile from "./pages/user/Profile.jsx";
import Wishlist from "./pages/user/Wishlist.jsx";
import DestinationDetail from "./pages/user/DestinationDetail.jsx";
import ExploreMap from "./pages/user/ExploreMap.jsx";
import AITripPlanner from "./pages/user/AITripPlanner.jsx";
import AttractionDetail from "./pages/user/AttractionDetail.jsx";
import SearchResults from "./pages/user/SearchResults.jsx";
import MyItineraries from "./pages/user/MyItineraries.jsx";

// Authentication pages
import Login from "./pages/auth/Login.jsx";
import Register from "./pages/auth/Register.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import ResetPassword from "./pages/auth/ResetPassword.jsx";

// Admin pages
import Dashboard from "./pages/admin/Dashboard.jsx";
import ManageTrips from "./pages/admin/ManageTrips.jsx";
import ManageOrders from "./pages/admin/ManageOrders.jsx";
import ManageUsers from "./pages/admin/ManageUsers.jsx";
import ManageDestinations from "./pages/admin/ManageDestinations.jsx";
import ManageActivities from "./pages/admin/ManageActivities.jsx";

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />

      {/* Reusable popup for guest actions */}
      <AuthPrompt />

      <Routes>
        {/* Customer-facing pages */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/packages" element={<Packages />} />
          <Route path="/destinations" element={<Destinations />} />
          <Route path="/p/:id" element={<Detail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/search" element={<SearchResults />} />

          {/* Authentication */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Destination details */}
          <Route
            path="/destination/:id"
            element={<DestinationDetail />}
          />

          <Route path="/map" element={<ExploreMap />} />
          <Route path="/ai-planner" element={<AITripPlanner />} />
          <Route
            path="/my-itineraries"
            element={
              <ProtectedRoute>
                <MyItineraries />
              </ProtectedRoute>
            }
          />
          <Route
            path="/attraction/:id"
            element={<AttractionDetail />}
          />

          {/* 404 */}
          <Route
            path="*"
            element={<p className="msg">Page not found.</p>}
          />
        </Route>

        {/* Protected admin pages */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute admin>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="trips" element={<ManageTrips />} />
          <Route path="orders" element={<ManageOrders />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="destinations" element={<ManageDestinations />} />
          <Route path="activities" element={<ManageActivities />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
