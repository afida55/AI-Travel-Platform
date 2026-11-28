
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../hooks/useCart.js";
import { API } from "../../services/api.js";
import TravelMap from "../../components/TravelMap.jsx";
import "./AITripPlanner.css";
import "./MyItineraries.css";

export default function MyItineraries() {
  const { add } = useCart();
  const navigate = useNavigate();

  const [itineraries, setItineraries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    loadItineraries();
  }, []);

  async function loadItineraries() {
    try {
      setLoading(true);
      setError("");

      const data = await API.myItineraries();
      setItineraries(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Could not load your itineraries.");
    } finally {
      setLoading(false);
    }
  }

  const formatCNY = (amount) =>
    `¥${Number(amount || 0).toLocaleString("en-US")}`;

  const formatDate = (value) => {
    if (!value) return "Date unavailable";
    return new Date(value).toLocaleString();
  };

  // Add one recommended package to the existing cart.
  function handleAddToCart(pkg) {
    if (!pkg?.id) {
      setError("This package cannot be added to your cart.");
      return;
    }

    add({
      id: pkg.id,
      type: "PACKAGE",
      date: "To be chosen",
      qty: 1,
    });

    navigate("/cart");
  }

  const renderAttraction = (title, attraction) => {
    if (!attraction) return null;

    return (
      <div className="ai-attraction">
        <span>{title}</span>

        {attraction.img && (
          <img
            src={attraction.img}
            alt={attraction.name}
            loading="lazy"
          />
        )}

        <h4>{attraction.name}</h4>

        {attraction.category && (
          <small>{attraction.category}</small>
        )}

        {attraction.description && (
          <p>{attraction.description}</p>
        )}
      </div>
    );
  };

  function renderSavedPlan(saved) {
    const result = saved.plan;

    if (!result) {
      return <p>Saved itinerary details are unavailable.</p>;
    }

    const itineraryAttractions = (result.itinerary || [])
      .flatMap((day) => [
        day.morning,
        day.afternoon,
        day.evening,
      ])
      .filter(Boolean)
      .map((attraction) => ({
        ...attraction,
        destinationName: result.destination,
      }));

    console.log("Itinerary attraction data:", itineraryAttractions);

    const packageCost = Number(result.total) || 0;

    const estimatedExpenses =
      result.estimatedExpenses != null
        ? Number(result.estimatedExpenses)
        : (result.itinerary || []).reduce(
            (sum, day) =>
              sum + Math.max(
                0,
                Number(day.estimatedExpense) || 0
              ),
            0
          );

    const estimatedTotal =
      result.estimatedTotal != null
        ? Number(result.estimatedTotal)
        : packageCost + estimatedExpenses;

    const tripBudget = Number(result.budget) || 0;

    const withinBudget =
      result.withinBudget != null
        ? result.withinBudget
        : estimatedTotal <= tripBudget;

    const budgetDifference =
      result.budgetDifference != null
        ? Number(result.budgetDifference)
        : estimatedTotal - tripBudget;

    return (
      <section className="ai-plan-result">
        <h2>Your {result.destination} Travel Plan</h2>
        <p>{result.summary}</p>

        <div className="ai-plan-overview">
          <p>
            <strong>Duration:</strong> {result.days} days
          </p>

          <p>
            <strong>Total budget:</strong>{" "}
            {formatCNY(tripBudget)}
          </p>

          <p>
            <strong>Package cost:</strong>{" "}
            {formatCNY(packageCost)}
          </p>

          <p>
            <strong>Additional estimated expenses:</strong>{" "}
            {formatCNY(estimatedExpenses)}
          </p>

          <div className="ai-budget-total">
            <span>Estimated total trip cost:</span>
            <strong>{formatCNY(estimatedTotal)}</strong>
          </div>

          <div
            className={`ai-budget-status ${
              withinBudget ? "within-budget" : "over-budget"
            }`}
            role="status"
          >
            {withinBudget ? (
              <>
                <strong>Within your budget</strong>
                <span>
                  Remaining budget:{" "}
                  {formatCNY(
                    Math.max(0, tripBudget - estimatedTotal)
                  )}
                </span>
              </>
            ) : (
              <>
                <strong>
                  Estimated cost exceeds your budget
                </strong>
                <span>
                  You may need an additional{" "}
                  {formatCNY(Math.max(0, budgetDifference))}.
                </span>
                <span>
                  Consider choosing a less expensive package
                  or reducing extra activities.
                </span>
              </>
            )}
          </div>
        </div>

        {itineraryAttractions.length > 0 && (
          <TravelMap
            attractions={itineraryAttractions}
            title="Explore Your AI-Generated Trip Route"
            showRoute={true}
            height="500px"
          />
        )}

        {result.itinerary?.length > 0 && (
          <section className="ai-daily-itinerary">
            <h2>Your Daily Itinerary</h2>

            {result.itinerary.map((day) => (
              <article
                className="ai-plan-item ai-day-card"
                key={day.day}
              >
                <h3>Day {day.day}</h3>

                <div className="ai-day-activities">
                  {renderAttraction("☀️ Morning", day.morning)}
                  {renderAttraction("🌤️ Afternoon", day.afternoon)}
                  {renderAttraction("🌙 Evening", day.evening)}
                </div>

                <div className="ai-day-food">
                  <h4>Food suggestions</h4>

                  {day.breakfast && (
                    <p>
                      <strong>Breakfast:</strong> {day.breakfast}
                    </p>
                  )}

                  {day.lunch && (
                    <p>
                      <strong>Lunch:</strong> {day.lunch}
                    </p>
                  )}

                  {day.dinner && (
                    <p>
                      <strong>Dinner:</strong> {day.dinner}
                    </p>
                  )}
                </div>

                <p>
                  <strong>Estimated daily expense:</strong>{" "}
                  ¥{day.estimatedExpense ?? 0}
                </p>

                {day.travelTip && (
                  <p>
                    <strong>Travel tip:</strong> {day.travelTip}
                  </p>
                )}
              </article>
            ))}
          </section>
        )}

        {result.items?.length > 0 && (
          <section className="ai-package-recommendations">
            <h2>Recommended Travel Packages</h2>

            {result.items.map((item, index) => (
              <article
                key={`${item.pkg?.id ?? index}-${index}`}
                className="ai-plan-item"
              >
                <h3>Day {item.day}</h3>
                <h4>{item.pkg?.title}</h4>
                <p>{item.pkg?.desc}</p>

                <p>
                  <strong>Price:</strong>{" "}
                  {formatCNY(item.pkg?.price)}
                </p>

                <p>
                  <strong>Duration:</strong>{" "}
                  {item.pkg?.days ?? 0} days
                </p>

                <button
                  type="button"
                  className="itinerary-add-cart-button"
                  onClick={() => handleAddToCart(item.pkg)}
                  disabled={!item.pkg?.id}
                >
                  Add to Cart
                </button>
              </article>
            ))}
          </section>
        )}

        {result.foodRecommendations?.length > 0 && (
          <section className="ai-extra-recommendations">
            <h2>Local Food Recommendations</h2>
            <ul>
              {result.foodRecommendations.map((food, index) => (
                <li key={index}>{food}</li>
              ))}
            </ul>
          </section>
        )}

        {result.travelTips?.length > 0 && (
          <section className="ai-extra-recommendations">
            <h2>Useful Travel Tips</h2>
            <ul>
              {result.travelTips.map((tip, index) => (
                <li key={index}>{tip}</li>
              ))}
            </ul>
          </section>
        )}

        <p className="ai-plan-source">
          Plan source:{" "}
          {result.source === "DEEPSEEK"
            ? "AI-generated"
            : result.source}
        </p>
      </section>
    );
  }

  if (loading) {
    return (
      <main className="my-itineraries-page">
        <p className="itinerary-status">
          Loading your saved itineraries...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="my-itineraries-page">
        <h1>My Itineraries</h1>
        <p className="itinerary-error">{error}</p>
        <button onClick={loadItineraries}>Try again</button>
      </main>
    );
  }

  return (
    <main className="my-itineraries-page">
      <div className="my-itineraries-header">
        <div>
          <h1>My Itineraries</h1>
          <p>Your previously generated AI travel plans.</p>
        </div>

        <button
          onClick={loadItineraries}
          className="itinerary-refresh"
        >
          Refresh
        </button>
      </div>

      {itineraries.length === 0 ? (
        <div className="itinerary-empty">
          <h2>No saved itineraries yet</h2>
          <p>
            Generate a travel plan using the AI Planner.
            Your plans will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="itinerary-list">
          {itineraries.map((item) => (
            <article className="itinerary-card" key={item.id}>
              <div className="itinerary-card-info">
                <h2>{item.destination}</h2>
                <p>{item.summary || "Your saved travel plan"}</p>

                <div className="itinerary-meta">
                  <span>{item.days} days</span>
                  <span>
                    Budget: {formatCNY(item.budget)}
                  </span>
                  <span>
                    {item.source === "DEEPSEEK"
                      ? "AI-generated"
                      : item.source}
                  </span>
                </div>

                <small>
                  Created: {formatDate(item.createdAt)}
                </small>
              </div>

              <button
                className="itinerary-view-button"
                onClick={() =>
                  setSelected(
                    selected?.id === item.id ? null : item
                  )
                }
              >
                {selected?.id === item.id
                  ? "Close Plan"
                  : "View Plan"}
              </button>

              {selected?.id === item.id && (
                <div className="itinerary-details">
                  {renderSavedPlan(item)}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
