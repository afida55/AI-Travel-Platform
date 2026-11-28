
import { Outlet, NavLink } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

export default function AdminLayout() {
  return (
    <>
      <Navbar />
      <main className="admin-main">
        <div className="adm">
          <aside aria-label="Admin navigation">
            <NavLink end to="/admin">Dashboard</NavLink>
            <NavLink to="/admin/trips">Trips</NavLink>
            <NavLink to="/admin/destinations">Destinations</NavLink>
            <NavLink to="/admin/activities">Activities</NavLink>
            <NavLink to="/admin/orders">Orders</NavLink>
            <NavLink to="/admin/users">Users</NavLink>
          </aside>
          <section>
            <Outlet />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
