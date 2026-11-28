import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { API } from "../../services/api.js";
import Card from "../../components/Card.jsx";
import "./DestinationDetail.css";
import AttractionCard from "../../components/AttractionCard.jsx";

// Handle different API response formats
function getArray(response) {
  if (Array.isArray(response)) return response;

  if (!response || typeof response !== "object") return [];

  const possibleKeys = [
    "data",
    "attractions",
    "packages",
    "destinations",
    "content",
    "results",
  ];

  for (const key of possibleKeys) {
    if (Array.isArray(response[key])) {
      return response[key];
    }
  }

  for (const key of possibleKeys) {
    if (response[key] && typeof response[key] === "object") {
      const result = getArray(response[key]);
      if (result.length > 0) return result;
    }
  }

  return [];
}

// Read the first available field name
function getField(item, ...keys) {
  for (const key of keys) {
    const value = item?.[key];

    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return null;
}

// Support different image field names
function getImage(item) {
  return (
    getField(
      item,
      "img",
      "imageUrl",
      "image",
      "coverImage",
      "image_url",
      "photo"
    ) || ""
  );
}

// Format attraction entry fee
function formatPrice(value, currency = "CNY") {
  if (value === null || value === undefined || value === "") {
    return "Not available";
  }

  const amount = Number(value);

  if (!Number.isNaN(amount) && amount === 0) {
    return "Free";
  }

  if (!Number.isNaN(amount)) {
    return `${currency === "CNY" ? "¥" : currency + " "}${amount.toFixed(2)}`;
  }

  return value;
}

export default function DestinationDetail() {
  const { id } = useParams();

  const [destination, setDestination] = useState(null);
  const [attractions, setAttractions] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadDestination() {
      setLoading(true);
      setError("");

      try {
        const destinationResponse = await API.destinations();
        const destinations = getArray(destinationResponse);

        const selected = destinations.find(
          (item) => Number(item.id) === Number(id)
        );

        if (!selected) {
          throw new Error("Destination not found.");
        }

        const [attractionResponse, packageResponse] =
          await Promise.all([
            API.attractions(id),
            API.packages({ destinationId: id }),
          ]);

        const attractionData = getArray(attractionResponse);
        const packageData = getArray(packageResponse);

        console.log("Selected destination:", selected);
        console.log("Loaded attractions:", attractionData);
        console.log("Loaded packages:", packageData);

        if (!cancelled) {
          setDestination(selected);
          setAttractions(attractionData);
          setPackages(packageData);
        }
      } catch (err) {
        console.error("Destination loading error:", err);

        if (!cancelled) {
          setError(
            err.message || "Unable to load destination details."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDestination();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="destination-detail-container">
        Loading destination...
      </main>
    );
  }

  if (error || !destination) {
    return (
      <main className="destination-detail-container">
        <p role="alert">
          {error || "Destination not found."}
        </p>

        <Link to="/destinations">
          Back to destinations
        </Link>
      </main>
    );
  }

  const destinationImage = getImage(destination);

  return (
    <main className="destination-detail-container">

      <Link
        to="/destinations"
        className="destination-back-link"
      >
        ← All destinations
      </Link>

      {/* DESTINATION HERO */}
      <section
        className="destination-detail-hero"
        style={
          destinationImage
            ? {
                backgroundImage: `url("${destinationImage}")`,
              }
            : {}
        }
      >
        <div className="destination-detail-hero-overlay">
          <span>{destination.country || "China"}</span>

          <h1>{destination.name}</h1>

          <p>
            {destination.description ||
              `Discover the attractions and experiences of ${destination.name}.`}
          </p>
        </div>
      </section>

      {/* ATTRACTIONS */}
      <section className="destination-content-section">

        <div className="destination-section-heading">
          <span className="section-kicker">
            EXPLORE THE CITY
          </span>

          <h2>
            Places to <em>discover.</em>
          </h2>

          <p>
            Explore the landmarks, attractions, and experiences
            that make {destination.name} special.
          </p>
        </div>

        {attractions.length > 0 ? (

          <div className="attraction-grid">
            {attractions.map((attraction, index) => (
              <AttractionCard
                key={attraction.id ?? index}
                attraction={attraction}
                destinationName={destination.name}
              />
            ))}
          </div>

        ) : (
          <p>
            No attractions are available for this destination yet.
          </p>
        )}

      </section>

      {/* TRAVEL PACKAGES */}
      <section className="destination-content-section destination-packages-section">

        <div className="destination-section-heading">
          <span className="section-kicker">
            PLAN YOUR JOURNEY
          </span>

          <h2>
            Explore available <em>packages.</em>
          </h2>

          <p>
            Find experiences and tours available in {destination.name}.
          </p>
        </div>

        {packages.length > 0 ? (
          <div className="grid">
            {packages.map((pkg) => (
              <Card key={pkg.id} p={pkg} />
            ))}
          </div>
        ) : (
          <p>
            No travel packages are available for this destination yet.
          </p>
        )}

        <Link
          to="/packages"
          className="destination-all-packages"
        >
          View all packages →
        </Link>

      </section>

    </main>
  );
}
