
import { useState } from "react";
import { useCart } from "../../hooks/useCart.js";
import { API } from "../../services/api.js";
import "./AITripPlanner.css";
import TravelMap from "../../components/TravelMap.jsx";

export default function AITripPlanner() {
  const { add } = useCart();

  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [travelers, setTravelers] = useState("2");
  const [budget, setBudget] = useState("");
  const [interests, setInterests] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [addedToCart, setAddedToCart] = useState(false);

  const interestOptions = [
    "Culture & History",
    "Nature",
    "Food",
    "Adventure",
    "Shopping",
    "Photography",
    "Relaxation",
  ];

  const toggleInterest = (interest) => {
    setInterests((current) =>
      current.includes(interest)
        ? current.filter((item) => item !== interest)
        : [...current, interest]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setAddedToCart(false);
    setResult(null);

    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);

    const days =
      Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;

    if (days < 1 || !Number.isFinite(days)) {
      setError("Please select a valid travel date range.");
      return;
    }

    if (days > 30) {
      setError("Trip duration cannot exceed 30 days.");
      return;
    }

    if (!Number.isFinite(Number(budget)) || Number(budget) <= 0) {
      setError("Please enter a valid travel budget.");
      return;
    }

    setLoading(true);

    try {
      const response = await API.plan({
        destination,
        days,
        budget: Number(budget),
        interests,
        request: `Travelers: ${travelers}. Start date: ${startDate}. End date: ${endDate}.`,
      });

      setResult(response);
    } catch (err) {
      setError(
        err.message ||
          "Unable to generate your travel plan. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Add recommended itinerary packages to the existing cart.
  const addItineraryToCart = () => {
    if (!startDate) {
      window.alert("Please select your travel start date first.");
      return;
    }

    const packages = (result?.items || []).filter(
      (item) => item?.pkg?.id != null
    );

    if (packages.length === 0) {
      window.alert("No recommended packages are available to add.");
      return;
    }

    packages.forEach((item) => {
      add({
        id: item.pkg.id,
        type: "PACKAGE",
        date: startDate,
        qty: 1,
      });
    });

    setAddedToCart(true);
    setError("");

    window.alert("Your recommended packages have been added to your cart!");
  };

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

  // Prepare attractions for the interactive itinerary map.
  // Preserve morning, afternoon, and evening order.
  const itineraryAttractions = (result?.itinerary || [])
    .flatMap((day) => [
      day.morning,
      day.afternoon,
      day.evening,
    ])
    .filter(Boolean)
    .map((attraction) => ({
      ...attraction,
      destinationName: result?.destination || destination,
    }));
  // Calculate budget values, including compatibility with older API responses.
  const packageCost = Number(result?.total) || 0;

  const estimatedExpenses =
    result?.estimatedExpenses != null
      ? Number(result.estimatedExpenses)
      : (result?.itinerary || []).reduce(
          (sum, day) => sum + Math.max(0, Number(day.estimatedExpense) || 0),
          0
        );

  const estimatedTotal =
    result?.estimatedTotal != null
      ? Number(result.estimatedTotal)
      : packageCost + estimatedExpenses;

  const tripBudget = Number(result?.budget) || 0;

  const withinBudget =
    result?.withinBudget != null
      ? result.withinBudget
      : estimatedTotal <= tripBudget;

  const budgetDifference =
    result?.budgetDifference != null
      ? Number(result.budgetDifference)
      : estimatedTotal - tripBudget;

  const formatCNY = (amount) =>
    `¥${Number(amount || 0).toLocaleString("en-US")}`;
  return (
    <main className="ai-planner-page">
      <section className="ai-planner-hero">
        <span>YOUR JOURNEY, INTELLIGENTLY PLANNED</span>

        <h1>
          Let AI plan your
          <br />
          <em>next adventure.</em>
        </h1>

        <p>
          Tell us what you love, where you want to go, and your
          budget. Wanderly will help create a personalized travel
          itinerary.
        </p>
      </section>

      <section className="ai-planner-content">
        <form className="ai-planner-form" onSubmit={handleSubmit}>
          <h2>Plan your perfect trip</h2>
          <p>Customize your journey with a few simple details.</p>

          <div className="ai-form-group">
            <label htmlFor="planner-destination">Destination</label>

            <select
              id="planner-destination"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              required
            >
              <option value="">Choose a destination</option>

              {[
                "Beijing",
                "Chengdu",
                "Shanghai",
                "Hangzhou",
                "Zhangjiajie",
                "Xi'an",
                "Guilin",
                "Chongqing",
                "Sanya",
                "Nanjing",
                "Suzhou",
                "Lijiang",
                "Jiuzhaigou",
                "Kunming",
                "Harbin",
              ].map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="ai-form-row">
            <div className="ai-form-group">
              <label htmlFor="planner-start">Start date</label>

              <input
                id="planner-start"
                type="date"
                value={startDate}
                min={new Date().toLocaleDateString("en-CA")}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setError("");

                  if (endDate && e.target.value > endDate) {
                    setEndDate("");
                  }
                }}
                required
              />
            </div>

            <div className="ai-form-group">
              <label htmlFor="planner-end">End date</label>

              <input
                id="planner-end"
                type="date"
                value={endDate}
                min={startDate || new Date().toLocaleDateString("en-CA")}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="ai-form-row">
            <div className="ai-form-group">
              <label htmlFor="planner-travelers">Travelers</label>

              <select
                id="planner-travelers"
                value={travelers}
                onChange={(e) => setTravelers(e.target.value)}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((number) => (
                  <option key={number} value={number}>
                    {number} {number === 1 ? "Traveler" : "Travelers"}
                  </option>
                ))}
              </select>
            </div>

            <div className="ai-form-group">
              <label htmlFor="planner-budget">
                Total budget (CNY)
              </label>

              <input
                id="planner-budget"
                type="number"
                min="1"
                max="10000000"
                placeholder="e.g. 3000"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="ai-form-group">
            <label>What interests you?</label>

            <div className="ai-interest-options">
              {interestOptions.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  className={
                    interests.includes(interest) ? "selected" : ""
                  }
                  onClick={() => toggleInterest(interest)}
                  aria-pressed={interests.includes(interest)}
                >
                  {interest}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="ai-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="ai-generate-button"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Generating your plan..."
              : "Generate my AI itinerary →"}
          </button>
        </form>

        {loading && (
          <div className="ai-plan-loading">
            <p>Creating your personalized travel plan...</p>
            <p>
              Wanderly is organizing attractions, activities, and
              travel suggestions for you.
            </p>
          </div>
        )}

        {result && (
          <section className="ai-plan-result">
            <h2>Your {result.destination} Travel Plan</h2>
            <p>{result.summary}</p>

            <div className="ai-plan-overview">
              <p><strong>Duration:</strong> {Number(result.days)} days</p>
              <p><strong>Travelers:</strong> {Number(travelers)}</p>
              <p><strong>Total budget:</strong> {formatCNY(tripBudget)}</p>
              <p><strong>Package cost:</strong> {formatCNY(packageCost)}</p>
              <p>
                <strong>Additional estimated expenses:</strong>{" "}
                {formatCNY(estimatedExpenses)}
              </p>

              <div className="ai-budget-total">
                <span>Estimated total trip cost:</span>
                <strong>{formatCNY(estimatedTotal)}</strong>
              </div>

              <div
                className={`ai-budget-status ${withinBudget ? "within-budget" : "over-budget"}`}
                role="status"
              >
                {withinBudget ? (
                  <>
                    <strong>Within your budget</strong>
                    <span>
                      Remaining budget: {formatCNY(Math.max(0, tripBudget - estimatedTotal))}
                    </span>
                  </>
                ) : (
                  <>
                    <strong>Estimated cost exceeds your budget</strong>
                    <span>
                      You may need an additional {formatCNY(Math.max(0, budgetDifference))}.
                    </span>
                    <span>Consider choosing a less expensive package or reducing extra activities.</span>
                  </>
                )}
              </div>
            </div>

            {/* Interactive itinerary map */}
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
                    key={`${item.pkg.id}-${index}`}
                    className="ai-plan-item"
                  >
                    <h3>Day {item.day}</h3>
                    <h4>{item.pkg.title}</h4>
                    <p>{item.pkg.desc}</p>

                    <p>
                      <strong>Price:</strong> ¥{item.pkg.price}
                    </p>

                    <p>
                      <strong>Duration:</strong> {item.pkg.days} days
                    </p>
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

            {!result.itinerary?.length &&
              !result.items?.length && (
                <p>
                  No itinerary or matching packages were returned.
                  Try adjusting your budget or trip duration.
                </p>
              )}

            {result.items?.some((item) => item?.pkg?.id != null) && (
              <div className="ai-cart-action">
                {addedToCart ? (
                  <p className="ai-cart-success" role="status">
                    ✓ Your recommended packages have been added to your cart!
                  </p>
                ) : (
                  <button
                    type="button"
                    className="ai-generate-button"
                    onClick={addItineraryToCart}
                  >
                    Add Itinerary to Cart →
                  </button>
                )}
              </div>
            )}

            <p className="ai-plan-source">
              Plan source: {result.source === "DEEPSEEK" ? "AI-generated" : result.source}
            </p>
          </section>
        )}
      </section>
    </main>
  );
}