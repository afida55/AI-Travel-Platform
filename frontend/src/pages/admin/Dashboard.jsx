
import { API } from "../../services/api.js";
import { useFetch } from "../../hooks/useFetch.js";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import "./Dashboard.css";

const STATUS_COLORS = {
  Pending: "#bd9b58",
  Paid: "#285643",
  Confirmed: "#548b70",
  Completed: "#193c31",
  Cancelled: "#c56d6d",
};

const STATUS_ORDER = [
  "Pending",
  "Paid",
  "Confirmed",
  "Completed",
  "Cancelled",
];

function getMonthlyRevenue(payments) {
  const now = new Date();

  // Show the current month and previous five months.
  const months = [];

  for (let i = 5; i >= 0; i--) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - i,
      1
    );

    const key = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}`;

    months.push({
      key,
      month: date.toLocaleDateString("en", {
        month: "short",
        year: "2-digit",
      }),
      revenue: 0,
    });
  }

  const monthMap = new Map(
    months.map((month) => [month.key, month])
  );

  (Array.isArray(payments) ? payments : []).forEach((payment) => {
    if (
      String(payment.status || "").toUpperCase() !== "SUCCESS" ||
      !payment.paidAt
    ) {
      return;
    }

    const paidDate = new Date(payment.paidAt);

    if (Number.isNaN(paidDate.getTime())) {
      return;
    }

    const key = `${paidDate.getFullYear()}-${String(
      paidDate.getMonth() + 1
    ).padStart(2, "0")}`;

    const month = monthMap.get(key);

    if (month) {
      month.revenue += Number(payment.amount) || 0;
    }
  });

  return months.map((month) => ({
    ...month,
    revenue: Number(month.revenue.toFixed(2)),
  }));
}

function getBookingStatuses(orders) {
  const counts = Object.fromEntries(
    STATUS_ORDER.map((status) => [status, 0])
  );

  (Array.isArray(orders) ? orders : []).forEach((order) => {
    const status = STATUS_ORDER.find(
      (item) =>
        item.toLowerCase() ===
        String(order.status || "").trim().toLowerCase()
    );

    if (status) {
      counts[status] += 1;
    }
  });

  return STATUS_ORDER.map((status) => ({
    name: status,
    value: counts[status],
  })).filter((item) => item.value > 0);
}

export default function Dashboard() {
  const { data: stats, error } = useFetch(() => API.adminStats());

  const {
    data: orders,
    error: ordersError,
  } = useFetch(() => API.allOrders());

  const {
    data: payments,
    error: paymentsError,
  } = useFetch(() => API.adminPayments());

  if (error) {
    return (
      <div className="dashboard-message dashboard-error">
        <span className="dashboard-message-icon">!</span>
        <div>
          <h3>Unable to load dashboard</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="dashboard-loading">
        <span className="dashboard-spinner" />
        <p>Loading dashboard...</p>
      </div>
    );
  }

  const cards = [
    {
      label: "Total Trips",
      value: stats.trips ?? 0,
      icon: "✈",
      description: "Available travel packages",
      color: "green",
    },
    {
      label: "Total Orders",
      value: stats.orders ?? 0,
      icon: "▤",
      description: "Customer bookings",
      color: "gold",
    },
    {
      label: "Total Users",
      value: stats.users ?? 0,
      icon: "♙",
      description: "Registered travelers",
      color: "blue",
    },
    {
      label: "Total Revenue",
      value: `¥${Number(stats.revenue ?? 0).toLocaleString()}`,
      icon: "¥",
      description: "Revenue from successful payments",
      color: "purple",
    },
  ];

  const recentOrders = Array.isArray(orders)
    ? [...orders]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .slice(0, 5)
    : [];

  const monthlyRevenue = getMonthlyRevenue(payments);
  const bookingStatuses = getBookingStatuses(orders);

  return (
    <div className="wanderly-dashboard">
      <div className="dashboard-heading">
        <div>
          <span className="dashboard-eyebrow">
            WANDERLY MANAGEMENT
          </span>
          <h1>Dashboard Overview</h1>
          <p>
            Welcome back! Here's an overview of your travel platform.
          </p>
        </div>

        <div className="dashboard-status">
          <span className="dashboard-status-dot" />
          System Overview
        </div>
      </div>

      <div className="dashboard-welcome">
        <div className="dashboard-welcome-content">
          <span>YOUR PLATFORM AT A GLANCE</span>
          <h2>Every journey starts with a great experience.</h2>
          <p>
            Monitor your travel packages, customer bookings, registered users,
            and platform revenue from one place.
          </p>
        </div>

        <div className="dashboard-welcome-icon" aria-hidden="true">
          ✈
        </div>
      </div>

      <div className="dashboard-section-heading">
        <div>
          <h2>Platform Statistics</h2>
          <p>Key numbers from your travel business</p>
        </div>

        <span className="dashboard-live-label">
          <span /> Current totals
        </span>
      </div>

      <div className="dashboard-stats">
        {cards.map((card) => (
          <div className="dashboard-stat-card" key={card.label}>
            <div className={`dashboard-stat-icon ${card.color}`}>
              {card.icon}
            </div>

            <div className="dashboard-stat-label">
              {card.label}
            </div>

            <div className="dashboard-stat-value">
              {card.value}
            </div>

            <div className="dashboard-stat-description">
              {card.description}
            </div>
          </div>
        ))}
      </div>

      {/* ANALYTICS CHARTS */}
      <div className="dashboard-section-heading dashboard-analytics-heading">
        <div>
          <h2>Business Analytics</h2>
          <p>Revenue trends and booking status overview</p>
        </div>
      </div>

      <div className="dashboard-charts">
        <section className="dashboard-chart-card">
          <div className="dashboard-chart-heading">
            <div>
              <h3>Monthly Revenue</h3>
              <p>Successful payments over the last six months</p>
            </div>
          </div>

          {paymentsError ? (
            <p className="dashboard-chart-message">
              Unable to load payment history.
            </p>
          ) : !payments ? (
            <p className="dashboard-chart-message">
              Loading revenue data...
            </p>
          ) : (
            <div className="dashboard-chart-area">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={monthlyRevenue}
                  margin={{
                    top: 15,
                    right: 15,
                    left: 5,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e9e6dc"
                  />

                  <XAxis
                    dataKey="month"
                    tick={{ fill: "#68756d", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{ fill: "#68756d", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) =>
                      `¥${Number(value).toLocaleString()}`
                    }
                  />

                  <Tooltip
                    formatter={(value) => [
                      `¥${Number(value).toLocaleString()}`,
                      "Revenue",
                    ]}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #e9e6dc",
                    }}
                  />

                  <Bar
                    dataKey="revenue"
                    name="Revenue"
                    fill="#285643"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={55}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="dashboard-chart-card">
          <div className="dashboard-chart-heading">
            <div>
              <h3>Booking Status</h3>
              <p>Distribution of customer bookings</p>
            </div>
          </div>

          {ordersError ? (
            <p className="dashboard-chart-message">
              Unable to load booking data.
            </p>
          ) : !orders ? (
            <p className="dashboard-chart-message">
              Loading booking data...
            </p>
          ) : bookingStatuses.length === 0 ? (
            <p className="dashboard-chart-message">
              No booking data available yet.
            </p>
          ) : (
            <div className="dashboard-chart-area">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={bookingStatuses}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    outerRadius={95}
                    innerRadius={48}
                    paddingAngle={3}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {bookingStatuses.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={STATUS_COLORS[entry.name]}
                      />
                    ))}
                  </Pie>

                  <Tooltip />

                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <div className="dashboard-recent-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>Recent Bookings</h2>
            <p>Latest customer bookings on your platform</p>
          </div>
        </div>

        {ordersError ? (
          <p className="dashboard-recent-message">
            Unable to load recent bookings.
          </p>
        ) : !orders ? (
          <p className="dashboard-recent-message">
            Loading recent bookings...
          </p>
        ) : recentOrders.length === 0 ? (
          <p className="dashboard-recent-message">
            No bookings found yet.
          </p>
        ) : (
          <div className="dashboard-recent-table-wrap">
            <table className="dashboard-recent-table">
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>#{order.id}</td>
                    <td>{order.user || "Customer"}</td>
                    <td>{order.date || "—"}</td>
                    <td>
                      ¥{Number(order.total ?? 0).toLocaleString()}
                    </td>
                    <td>
                      <span
                        className={`dashboard-order-status ${String(
                          order.status || ""
                        ).toLowerCase()}`}
                      >
                        {order.status || "Unknown"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="dashboard-bottom-panel">
        <div className="dashboard-bottom-icon">✦</div>
        <div>
          <h3>Keep your travel platform running smoothly</h3>
          <p>
            Manage destinations, review bookings, and keep traveler information
            up to date using the administration menu.
          </p>
        </div>
      </div>
    </div>
  );
}
