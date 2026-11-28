
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { API } from "../../services/api.js";
import DestinationCard from "../../components/DestinationCard.jsx";
import "./Destinations.css";

function getItems(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.content)) return response.content;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

export default function Destinations() {
  const [destinations, setDestinations] = useState([]);
  const [attractions, setAttractions] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadDestinations() {
      try {
        setLoading(true);
        setError("");

        const destinationResponse = await API.destinations();
        const destinationList = getItems(destinationResponse);

        const attractionResponses = await Promise.all(
          destinationList.map(async (destination) => {
            const response = await API.attractions(destination.id);
            const items = getItems(response);

            return items.map((attraction) => ({
              ...attraction,
              img:
                attraction.img ||
                attraction.imageUrl ||
                attraction.image,
              destinationId: destination.id,
              destinationName: destination.name,
            }));
          })
        );

        if (!cancelled) {
          setDestinations(destinationList);
          setAttractions(attractionResponses.flat());
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load destinations.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDestinations();

    return () => {
      cancelled = true;
    };
  }, []);

  // Get categories dynamically from all attractions.
  const categories = useMemo(() => {
    return [
      ...new Set(
        attractions
          .map((place) => place.category?.trim())
          .filter(Boolean)
      ),
    ].sort();
  }, [attractions]);

  // Filter destinations using their attractions.
  const filteredDestinations = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return destinations.filter((destination) => {
      const destinationAttractions = attractions.filter(
        (place) => String(place.destinationId) === String(destination.id)
      );

      const matchesCategory =
        selectedCategory === "All" ||
        destinationAttractions.some(
          (place) => place.category === selectedCategory
        );

      const matchesSearch =
        !searchText ||
        destination.name?.toLowerCase().includes(searchText) ||
        destinationAttractions.some((place) =>
          [
            place.name,
            place.description,
            place.category,
          ]
            .filter(Boolean)
            .some((value) =>
              String(value).toLowerCase().includes(searchText)
            )
        );

      return matchesCategory && matchesSearch;
    });
  }, [destinations, attractions, search, selectedCategory]);

  function clearFilters() {
    setSearch("");
    setSelectedCategory("All");
  }

  return (
    <main
      className="section-container"
      style={{ paddingTop: "48px", paddingBottom: "64px" }}
    >
      <div className="section-heading">
        <div>
          <span className="section-kicker">EXPLORE CHINA</span>
          <h2>
            Find your next <em>destination.</em>
          </h2>
          <p>
            Discover cities, landmarks, culture, and unforgettable experiences.
          </p>
        </div>

        <Link to="/" className="section-link">
          Back to home <span>↗</span>
        </Link>
      </div>

      {loading && <p>Loading destinations and attractions...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && (
        <>
          {/* Search */}
          <div className="destination-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search destinations, attractions or places..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {/* Category filters */}
          <div className="destination-category-filters">
            <button
              type="button"
              className={
                selectedCategory === "All" ? "active" : ""
              }
              onClick={() => setSelectedCategory("All")}
            >
              All destinations
            </button>

            {categories.map((category) => (
              <button
                type="button"
                key={category}
                className={
                  selectedCategory === category ? "active" : ""
                }
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Results count */}
          <div className="destination-results-count">
            Showing <strong>{filteredDestinations.length}</strong> of{" "}
            <strong>{destinations.length}</strong> destinations
          </div>

          {/* Destination results */}
          {destinations.length === 0 ? (
            <p>No destinations are available yet.</p>
          ) : filteredDestinations.length === 0 ? (
            <div className="destination-no-results">
              <p>No matching destinations found.</p>
              <button type="button" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          ) : (
            <div className="destination-grid">
              {filteredDestinations.map((destination) => (
                <DestinationCard
                  key={destination.id}
                  destination={destination}
                />
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
