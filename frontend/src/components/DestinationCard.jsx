import { Link } from "react-router-dom";
import "./DestinationCard.css";

export default function DestinationCard({ destination }) {
  const image =
    destination.img ||
    destination.imageUrl ||
    destination.image ||
    destination.coverImage ||
    destination.image_url;

  const rating = destination.rating;

  const attractionCount =
    destination.attractionCount ?? destination.attractionsCount;

  const recommendedDays =
    destination.recommendedDays ?? destination.recommended_days;

  const averageDailyBudget =
    destination.averageDailyBudget ?? destination.average_daily_budget;

  const stats = [
    {
      value: rating != null ? `${Number(rating).toFixed(1)}/5` : "—",
      label: "Traveler rating",
    },
    {
      value: attractionCount ?? "—",
      label: "Attractions",
    },
    {
      value: recommendedDays != null
        ? `${recommendedDays} days`
        : "—",
      label: "Recommended stay",
    },
    {
      value: averageDailyBudget != null
        ? `¥${Number(averageDailyBudget).toFixed(0)}`
        : "—",
      label: "Average daily cost",
    },
  ];

  return (
    <Link
      className="destination-card"
      to={`/destination/${destination.id}`}
    >
      <div
        className="destination-card-image"
        style={
          image
            ? { backgroundImage: `url("${image}")` }
            : {}
        }
      >
        <div className="destination-card-image-overlay">
          <span className="destination-card-country">
            {destination.country || "China"}
          </span>

          <div className="destination-card-stats">
            {stats.map((stat, index) => (
              <div
                className="destination-card-stat"
                key={index}
              >
                <span className="destination-card-stat-value">
                  {index === 0 && stat.value !== "—" && (
                    <span className="destination-card-star">
                      ★
                    </span>
                  )}
                  {stat.value}
                </span>

                <span className="destination-card-stat-label">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="destination-card-content">
        <h3>{destination.name}</h3>

        <p>
          {destination.description ||
            "Discover the beauty and experiences of this destination."}
        </p>

        <span className="destination-card-link">
          Explore attractions <span>↗</span>
        </span>
      </div>
    </Link>
  );
}