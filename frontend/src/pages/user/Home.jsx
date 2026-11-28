
import { useEffect, useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API, store } from "../../services/api.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import DestinationCard from "../../components/DestinationCard.jsx";
import "./Home.css";
import AIChatBox from "../../components/AIChatBox";

const HERO_IMAGES = [
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2200&q=85",
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2200&q=85",
  "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=2200&q=85",
  "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2200&q=85",
  "https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=2200&q=85",
];

const FEATURES = [
  {
    icon: "✦",
    title: "Personalized trips",
    description: "Plans tailored to your interests and budget.",
  },
  {
    icon: "⌂",
    title: "Handpicked stays",
    description: "Comfortable places for every adventure.",
  },
  {
    icon: "◎",
    title: "Local experiences",
    description: "Discover beyond the usual tourist spots.",
  },
  {
    icon: "✧",
    title: "AI trip planner",
    description: "Create day-by-day itineraries.",
  },
];

export default function Home() {
  const navigate = useNavigate();
  const { requireAuth } = useContext(AuthContext);

  const [list, setList] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [err, setErr] = useState("");

  const [destinationError, setDestinationError] = useState("");
  const [searchError, setSearchError] = useState("");

  const [heroSlides, setHeroSlides] = useState({
    active: 0,
    previous: HERO_IMAGES.length - 1,
  });

  const [search, setSearch] = useState({
    destination: "",
    checkIn: "",
    checkOut: "",
    travelers: 2,
  });

  // Load featured packages.
  useEffect(() => {
    let active = true;

    API.packages()
      .then((packages) => {
        if (active) {
          setList(Array.isArray(packages) ? packages.slice(0, 4) : []);
        }
      })
      .catch((error) => {
        if (active) {
          setErr(error.message || "Unable to load packages.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Load popular destinations.
  useEffect(() => {
    let active = true;

    async function loadDestinations() {
      try {
        const response = await API.destinations();

        const items = Array.isArray(response)
          ? response
          : Array.isArray(response?.data)
            ? response.data
            : [];

        if (active) {
          setDestinations(items.slice(0, 6));
        }
      } catch (error) {
        if (active) {
          setDestinationError(
            error.message || "Unable to load destinations."
          );
        }
      }
    }

    loadDestinations();

    return () => {
      active = false;
    };
  }, []);

  // Automatic hero slideshow.
  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = setInterval(() => {
      setHeroSlides((current) => ({
        previous: current.active,
        active: (current.active + 1) % HERO_IMAGES.length,
      }));
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  const updateSearch = (key) => (event) => {
    setSearch((previous) => ({
      ...previous,
      [key]: event.target.value,
    }));
  };

  // Handle travel search.
  const handleSearch = (event) => {
    event.preventDefault();
    setSearchError("");

    const travelers = Math.floor(Number(search.travelers));

    if (
      !Number.isFinite(travelers) ||
      travelers < 1 ||
      travelers > 10
    ) {
      setSearchError("Please choose between 1 and 10 travelers.");
      return;
    }

    if (
      search.checkIn &&
      search.checkOut &&
      search.checkOut <= search.checkIn
    ) {
      setSearchError("Check-out must be after check-in.");
      return;
    }

    store.set("trip", {
      ci: search.checkIn,
      co: search.checkOut,
      tv: travelers,
    });

    navigate(
      `/search?q=${encodeURIComponent(search.destination.trim())}`
    );
  };

  // Guest protection for AI planner.
  const handleAIPlanner = (event) => {
    if (!requireAuth()) {
      event.preventDefault();
    }
  };

  return (
    <main className="wanderly-home">

      {/* HERO SLIDESHOW */}
      <section className="wanderly-hero">
        {HERO_IMAGES.map((image, index) => {
          let slideClass = "hero-slide-next";

          if (index === heroSlides.active) {
            slideClass = "hero-slide-active";
          } else if (index === heroSlides.previous) {
            slideClass = "hero-slide-previous";
          }

          return (
            <div
              key={image}
              className={`hero-slide ${slideClass}`}
              style={{ backgroundImage: `url("${image}")` }}
              aria-hidden="true"
            />
          );
        })}

        <div className="hero-overlay" />

        <div className="hero-content">
          <span className="hero-eyebrow">
            <span className="eyebrow-line" />
            THE WORLD IS WAITING
            <span className="eyebrow-line" />
          </span>

          <h1>
            Go somewhere <em>new.</em>
          </h1>

          <p className="hero-description">
            Your next favorite place might be just one trip away.
            Discover extraordinary places and make every journey your own.
          </p>


<div className="hero-actions">
  <Link to="/packages" className="wanderly-btn btn-light">
    Explore destinations <span>↗</span>
  </Link>

  <a href="#ai-planner" className="hero-text-link">
    Plan your trip with AI <span>↓</span>
  </a>

  <Link to="/my-itineraries" className="hero-text-link">
    My Itineraries <span>↗</span>
  </Link>
</div>

        </div>

        <div className="hero-bottom">
          <span>MADE FOR THE CURIOUS</span>
          <span>
            {String(heroSlides.active + 1).padStart(2, "0")} /{" "}
            {String(HERO_IMAGES.length).padStart(2, "0")}
          </span>
        </div>
      </section>

      {/* SEARCH */}
      <section className="search-section" aria-label="Search trips">
        <form className="travel-search" onSubmit={handleSearch}>
          <label className="search-field">
            <span className="search-icon">⌖</span>
            <span className="field-content">
              <span className="field-label">Destination</span>
              <input
                value={search.destination}
                onChange={updateSearch("destination")}
                placeholder="Where do you want to go?"
                aria-label="Destination"
              />
            </span>
          </label>

          <label className="search-field">
            <span className="search-icon">▦</span>
            <span className="field-content">
              <span className="field-label">Check in</span>
              <input
                type="date"
                value={search.checkIn}
                onChange={updateSearch("checkIn")}
                aria-label="Check-in date"
              />
            </span>
          </label>

          <label className="search-field">
            <span className="search-icon">▦</span>
            <span className="field-content">
              <span className="field-label">Check out</span>
              <input
                type="date"
                min={search.checkIn || undefined}
                value={search.checkOut}
                onChange={updateSearch("checkOut")}
                aria-label="Check-out date"
              />
            </span>
          </label>

          <label className="search-field travelers-field">
            <span className="search-icon">♙</span>
            <span className="field-content">
              <span className="field-label">Travelers</span>
              <input
                type="number"
                min="1"
                max="10"
                value={search.travelers}
                onChange={updateSearch("travelers")}
                aria-label="Number of travelers"
              />
            </span>
          </label>

          <button className="wanderly-btn search-button" type="submit">
            Search trips <span>↗</span>
          </button>
        </form>

        {searchError && (
          <p className="search-error" role="alert">
            {searchError}
          </p>
        )}
      </section>

      {/* THE WANDERLY DIFFERENCE */}
      <section className="why-wanderly-section">
        <div className="why-heading">
          <span className="section-kicker">
            THE WANDERLY DIFFERENCE
          </span>

          <h2>
            Travel better. <em>Discover more.</em>
          </h2>

          <p>
            Thoughtful tools and inspiration to make every part of your
            journey easier.
          </p>
        </div>

        <div className="features-section">
          {FEATURES.map((feature) => (
            <article className="feature-item" key={feature.title}>
              <span className="feature-icon" aria-hidden="true">
                {feature.icon}
              </span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* FEATURED PACKAGES */}
      <section className="destinations-section section-container">
        <div className="section-heading">
          <div>
            <span className="section-kicker">
              HANDPICKED FOR YOUR NEXT GETAWAY
            </span>

            <h2>
              Featured travel <em>packages.</em>
            </h2>

            <p>
              Explore a curated selection of trips and find the journey
              that feels right for you.
            </p>
          </div>

          <Link to="/packages" className="section-link">
            Explore all trips <span>↗</span>
          </Link>
        </div>

        {list.length > 0 ? (
          <div className="destination-grid">
            {list.map((item) => (
              <div className="destination-card-wrapper" key={item.id}>
                <Card p={item} />
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-destinations">
            {err ? (
              <p>
                Travel packages could not be loaded. Please try again later.
              </p>
            ) : (
              <p>Discovering travel packages for you...</p>
            )}
          </div>
        )}

        <div className="mobile-explore">
          <Link to="/packages" className="wanderly-btn btn-outline">
            Explore all trips <span>↗</span>
          </Link>
        </div>
      </section>

      {/* POPULAR DESTINATIONS */}
      <section className="popular-destinations-section section-container">
        <div className="section-heading">
          <div>
            <span className="section-kicker">PLACES THAT INSPIRE</span>

            <h2>
              Popular <em>destinations.</em>
            </h2>

            <p>
              Discover remarkable places, local highlights, and
              experiences worth travelling for.
            </p>
          </div>

          <Link to="/destinations" className="section-link">
            Explore all destinations <span>↗</span>
          </Link>
        </div>

        {destinations.length > 0 ? (
          <div className="popular-destinations-grid">
            {destinations.map((destination) => (
              <DestinationCard
                key={destination.id}
                destination={destination}
              />
            ))}
          </div>
        ) : (
          <div className="empty-destinations">
            {destinationError ? (
              <p>{destinationError}</p>
            ) : (
              <p>Discovering popular destinations for you...</p>
            )}
          </div>
        )}
      </section>

      {/* AI TRAVEL PLANNER PROMOTION */}
      <section className="ai-section" id="ai-planner">
        <div className="ai-inner">
          <div className="ai-copy">
            <span className="section-kicker ai-kicker">
              <span className="sparkle">✦</span>
              YOUR PERSONAL TRAVEL ASSISTANT
            </span>

            <h2>
              Your dream trip,
              <br />
              <em>thoughtfully planned.</em>
            </h2>

            <p>
              Tell us what you love, where you want to go, and your
              budget. Let AI help you turn those ideas into a journey
              worth remembering.
            </p>

            <div className="ai-benefits">
              <span>
                <b>✓</b> Personalized itineraries
              </span>
              <span>
                <b>✓</b> Budget-aware suggestions
              </span>
              <span>
                <b>✓</b> Day-by-day trip ideas
              </span>
            </div>
          </div>

          <div className="ai-planner-card">
            <div className="planner-card-heading">
              <span className="planner-icon">✦</span>
              <div>
                <h3>Ready to plan your adventure?</h3>
                <p>Let AI create a personalized itinerary for you.</p>
              </div>
            </div>

            <Link
              to="/ai-planner"
              className="wanderly-btn planner-submit"
              onClick={handleAIPlanner}
            >
              Create My Itinerary <span>↗</span>
            </Link>
          </div>
        </div>
      </section>

      {/* PACKAGE LOADING ERROR */}
      {err && (
        <div className="result-message error-message" role="alert">
          {err}
        </div>
      )}

      {/* AI CHAT BOX */}
      <AIChatBox />
    </main>
  );
}
