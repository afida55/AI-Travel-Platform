
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API } from "../../services/api.js";
import Card from "../../components/Card.jsx";
import "./SearchResults.css";

function getItems(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.content)) return response.content;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

function matchesText(values, query) {
  const text = query.trim().toLowerCase();

  if (!text) return true;

  return values
    .filter((value) => value !== null && value !== undefined)
    .some((value) =>
      String(value).toLowerCase().includes(text)
    );
}

export default function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";

  const [input, setInput] = useState(query);
  const [category, setCategory] = useState("All");

  const [packages, setPackages] = useState([]);
  const [attractions, setAttractions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setInput(query);
  }, [query]);

  // Load packages and attractions from every destination.
  useEffect(() => {
    let cancelled = false;

    async function loadResults() {
      try {
        setLoading(true);
        setError("");

        const [packageResponse, destinationResponse] =
          await Promise.all([
            API.packages({ q: query.trim() }),
            API.destinations(),
          ]);

        const packageList = getItems(packageResponse);
        const destinationList = getItems(destinationResponse);

        const attractionResponses = await Promise.all(
          destinationList.map(async (destination) => {
            const response = await API.attractions(destination.id);

            return getItems(response).map((attraction) => ({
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
          setPackages(packageList);
          setAttractions(attractionResponses.flat());
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load search results.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadResults();

    return () => {
      cancelled = true;
    };
  }, [query]);

  // Build category filters from all available attractions.
  const categories = useMemo(() => {
    const uniqueCategories = [
      ...new Set(
        attractions
          .map((item) => item.category?.trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));

    return ["All", ...uniqueCategories];
  }, [attractions]);

  // Search attraction name, description, category, and destination.
  const filteredAttractions = useMemo(() => {
    return attractions.filter((item) => {
      const matchesCategory =
        category === "All" || item.category === category;

      const matchesQuery = matchesText(
        [
          item.name,
          item.description,
          item.category,
          item.destinationName,
        ],
        query
      );

      return matchesCategory && matchesQuery;
    });
  }, [attractions, category, query]);

  // Packages remain visible regardless of the selected attraction category.
  const filteredPackages = useMemo(() => {
    return packages.filter((item) =>
      matchesText(
        [
          item.title,
          item.name,
          item.description,
          item.destination,
          item.destinationName,
          item.type,
        ],
        query
      )
    );
  }, [packages, query]);

  function handleSubmit(event) {
    event.preventDefault();

    const value = input.trim();

    setCategory("All");
    setSearchParams(value ? { q: value } : {});
  }

  function clearSearch() {
    setInput("");
    setCategory("All");
    setSearchParams({});
  }

  const totalResults =
    filteredPackages.length + filteredAttractions.length;

  return (
    <main className="universal-search-page">
      <section className="universal-search-header">
        <span className="universal-search-kicker">
          WANDERLY DISCOVERY
        </span>

        <h1>
          Find your next <em>adventure.</em>
        </h1>

        <p>
          Discover travel packages and amazing attractions
          across China.
        </p>

        <form
          className="universal-search-form"
          onSubmit={handleSubmit}
        >
          <span className="universal-search-icon">⌕</span>

          <input
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Search a city, attraction, or travel package..."
            aria-label="Search packages and attractions"
          />

          <button type="submit">Search</button>
        </form>
      </section>

      <section className="universal-search-content">
        {loading && (
          <p className="universal-search-message">
            Searching travel packages and attractions...
          </p>
        )}

        {error && (
          <p className="universal-search-error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && (
          <>
            <div className="universal-search-summary">
              <div>
                <h2>
                  {query
                    ? `Results for "${query}"`
                    : "Explore everything"}
                </h2>

                <p>{totalResults} matching results found</p>
              </div>

              {query && (
                <button
                  type="button"
                  className="universal-clear-button"
                  onClick={clearSearch}
                >
                  Clear search
                </button>
              )}
            </div>

            {/* Attraction category filters */}
            <div className="universal-category-filter">
              <span>Attraction category:</span>

              {categories.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={category === item ? "active" : ""}
                  onClick={() => setCategory(item)}
                >
                  {item === "All" ? "All categories" : item}
                </button>
              ))}
            </div>

            {/* Travel packages */}
            <section className="universal-result-section">
              <div className="universal-section-heading">
                <h2>Travel packages</h2>
                <span>{filteredPackages.length} found</span>
              </div>

              {filteredPackages.length > 0 ? (
                <div className="universal-package-grid">
                  {filteredPackages.map((item) => (
                    <Card key={item.id} p={item} />
                  ))}
                </div>
              ) : (
                <p className="universal-empty">
                  No matching travel packages found.
                </p>
              )}
            </section>

            {/* Attractions */}
            <section className="universal-result-section">
              <div className="universal-section-heading">
                <h2>Attractions</h2>
                <span>{filteredAttractions.length} found</span>
              </div>

              {filteredAttractions.length > 0 ? (
                <div className="universal-attraction-grid">
                  {filteredAttractions.map((item) => (
                    <Link
                      to={`/attraction/${item.id}`}
                      className="universal-attraction-card"
                      key={item.id}
                    >
                      {item.img ? (
                        <img
                          src={item.img}
                          alt={item.name || "Attraction"}
                        />
                      ) : (
                        <div className="universal-attraction-placeholder">
                          Wanderly
                        </div>
                      )}

                      <div className="universal-attraction-info">
                        <span>
                          {item.category || "Attraction"}
                        </span>

                        <h3>{item.name}</h3>

                        <p>{item.destinationName}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="universal-empty">
                  No matching attractions found.
                </p>
              )}
            </section>

            {totalResults === 0 && (
              <div className="universal-no-results">
                <h3>No results found</h3>
                <p>
                  Try another city, attraction name, or package keyword.
                </p>

                <button type="button" onClick={clearSearch}>
                  Show everything
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
