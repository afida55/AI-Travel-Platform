import { useState, useEffect } from "react";
import { API, store } from "../../services/api.js";
import Card from "../../components/Card.jsx";
import { TYPES } from "../../utils/constants.js";
import "./Packages.css";

export default function Packages() {
  const [q, setQ] = useState(() => {
    const value = store.get("fq", "");
    store.set("fq", "");
    return value;
  });

  const [type, setType] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [destinations, setDestinations] = useState([]);
  const [list, setList] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  // Load packages whenever a filter changes
  useEffect(() => {
    let active = true;

    setLoading(true);
    setErr("");

    API.packages({
      q: q.trim(),
      type,
      destinationId,
    })
      .then((data) => {
        if (active) {
          setList(Array.isArray(data) ? data : []);
        }
      })
      .catch((e) => {
        if (active) {
          setErr(e.message || "Unable to load trips.");
          setList([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, type, destinationId]);

  // Load available destinations for the dropdown
  useEffect(() => {
    API.destinations()
      .then((data) => {
        setDestinations(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        console.error("Unable to load destinations:", error);
      });
  }, []);

  // Reset all filters
  const clearFilters = () => {
    setQ("");
    setType("");
    setDestinationId("");
    setErr("");
  };

  return (
    <div className="packages-page">
      <section className="packages-hero">
        <div className="packages-hero-overlay" />

        <div className="packages-hero-content">
          <span className="packages-eyebrow">
            DISCOVER SOMETHING EXTRAORDINARY
          </span>

          <h1>
            Explore the world,
            <br />
            <em>your way.</em>
          </h1>

          <p>
            From peaceful escapes to unforgettable adventures, discover
            destinations that turn your travel dreams into memories.
          </p>

          <a href="#/destinations" className="packages-hero-button">
            Explore destinations <span>↓</span>
          </a>
        </div>

        <div className="packages-hero-caption">
          <span />
          FIND YOUR NEXT CHAPTER
        </div>
      </section>

      <section className="packages-content" id="explore-trips">
        <div className="packages-heading">
          <div>
            <span className="packages-section-label">
              THE WANDERLY COLLECTION
            </span>

            <h2>Find your next escape.</h2>

            <p>
              Thoughtfully selected destinations for every kind of traveler.
            </p>
          </div>

          <div className="packages-count">
            <strong>{list.length}</strong>
            <span>
              {list.length === 1 ? "package" : "packages"}
            </span>
          </div>
        </div>

        <div className="packages-toolbar">
          {/* Search */}
          <div className="packages-search">
            <span className="packages-search-icon" aria-hidden="true">
              ⌕
            </span>

            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Where would you like to go?"
              aria-label="Search destinations or interests"
            />

            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          {/* Destination filter */}
          <div className="packages-filter-wrapper">
            <label htmlFor="packages-destination-filter">
              DESTINATION
            </label>

            <select
              id="packages-destination-filter"
              className="packages-filter"
              value={destinationId}
              onChange={(e) => setDestinationId(e.target.value)}
            >
              <option value="">All destinations</option>

              {destinations.map((destination) => (
                <option key={destination.id} value={destination.id}>
                  {destination.name}
                </option>
              ))}
            </select>
          </div>

          {/* Travel style filter */}
          <div className="packages-filter-wrapper">
            <label htmlFor="packages-type-filter">
              TRAVEL STYLE
            </label>

            <select
              id="packages-type-filter"
              className="packages-filter"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">All experiences</option>

              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Error message */}
        {err && (
          <div className="packages-error" role="alert">
            <span>!</span>
            <p>{err}</p>

            <button type="button" onClick={() => setErr("")}>
              Dismiss
            </button>
          </div>
        )}

        {/* Package results */}
        {loading ? (
          <div className="packages-status">
            <span className="packages-spinner" />
            <p>Finding your next adventure...</p>
          </div>
        ) : list.length > 0 ? (
          <>
            <div className="packages-results-heading">
              <span>
                {q || type || destinationId
                  ? "YOUR SEARCH RESULTS"
                  : "PLACES WORTH DISCOVERING"}
              </span>

              {(q || type || destinationId) && (
                <button type="button" onClick={clearFilters}>
                  Clear filters ×
                </button>
              )}
            </div>

            <div className="packages-grid">
              {list.map((p) => (
                <Card key={p.id} p={p} />
              ))}
            </div>
          </>
        ) : (
          <div className="packages-empty">
            <span className="packages-empty-icon" aria-hidden="true">
              ⌕
            </span>

            <h3>No packages found</h3>

            <p>
              We couldn't find a trip matching your search. Try another
              destination or explore a different travel style.
            </p>

            <button
              className="packages-reset"
              type="button"
              onClick={clearFilters}
            >
              Explore all trips
            </button>
          </div>
        )}

        <div className="packages-bottom-note">
          <span>✦</span>
          <p>Every journey has a story. Let yours begin with Wanderly.</p>
        </div>
      </section>
    </div>
  );
}
