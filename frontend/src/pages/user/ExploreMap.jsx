
import { useEffect, useState } from "react";
import { API } from "../../services/api.js";
import TravelMap from "../../components/TravelMap.jsx";

export default function ExploreMap() {
  const [attractions, setAttractions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadMapData() {
      try {
        setLoading(true);
        setError("");

        // Load all destinations.
        const destinationsResponse = await API.destinations();

        const destinations = Array.isArray(destinationsResponse)
          ? destinationsResponse
          : destinationsResponse?.content || destinationsResponse?.data || [];

        // Load attractions for every destination.
        const attractionResponses = await Promise.all(
          destinations.map(async (destination) => {
            const response = await API.attractions(destination.id);

            const items = Array.isArray(response)
              ? response
              : response?.content || response?.data || [];

            return items.map((attraction) => ({
              ...attraction,
              img: attraction.img || attraction.imageUrl || attraction.image,
              rating: attraction.rating,
              destinationName: destination.name,
            }));
          })
        );

        const allAttractions = attractionResponses.flat();

        if (!cancelled) {
          setAttractions(allAttractions);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load attractions.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadMapData();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="container" style={{ padding: "60px 20px", textAlign: "center" }}>
        <h2>Loading Explore Map...</h2>
        <p>Collecting attractions from all destinations.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container" style={{ padding: "60px 20px", textAlign: "center" }}>
        <h2>Unable to load map</h2>
        <p>{error}</p>
      </div>
    );
  }

  const mappedCount = attractions.filter((item) => {
    const lat = Number(item.latitude ?? item.lat);
    const lng = Number(item.longitude ?? item.lng ?? item.lon);

    return (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat !== 0 &&
      lng !== 0
    );
  }).length;

  return (
    <div className="container" style={{ padding: "30px 20px" }}>
      <div style={{ marginBottom: "20px" }}>
        <h1>Explore China on the Map</h1>
        <p>
          Discover amazing attractions across our destinations
          and explore your next adventure.
        </p>
        <p>
          <strong>{mappedCount}</strong> attractions with coordinates
          across <strong>15 destinations</strong>
        </p>
      </div>

      <TravelMap
        attractions={attractions}
        title="Explore Attractions Across China"
        showRoute={false}
        height="600px"
      />
    </div>
  );
}
