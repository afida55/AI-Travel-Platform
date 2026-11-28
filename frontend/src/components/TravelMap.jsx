
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";

import { useEffect, useMemo, useRef, useState } from "react";

import "leaflet/dist/leaflet.css";
import "./TravelMap.css";

// Automatically adjust the map to show attractions.
function FitMapBounds({ locations, selectedPlace }) {
  const map = useMap();

  useEffect(() => {
    if (selectedPlace) {
      map.flyTo(
        [selectedPlace.latitude, selectedPlace.longitude],
        13,
        { duration: 1 }
      );
      return;
    }

    if (locations.length === 0) return;

    if (locations.length === 1) {
      map.setView(
        [locations[0].latitude, locations[0].longitude],
        13
      );
      return;
    }

    const bounds = locations.map((place) => [
      place.latitude,
      place.longitude,
    ]);

    map.fitBounds(bounds, { padding: [40, 40] });
  }, [locations, selectedPlace, map]);

  return null;
}

// Opens the popup when an attraction is selected.
function SelectedMarker({ selectedPlace, markerRefs }) {
  useEffect(() => {
    if (!selectedPlace) return;

    const marker = markerRefs.current[selectedPlace.mapKey];

    if (marker) {
      marker.openPopup();
    }
  }, [selectedPlace, markerRefs]);

  return null;
}

export default function TravelMap({
  attractions = [],
  title = "Your Travel Map",
  showRoute = true,
  height = "500px",
}) {
  const [search, setSearch] = useState("");
  const [selectedDestination, setSelectedDestination] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedPlace, setSelectedPlace] = useState(null);

  const markerRefs = useRef({});

  // Keep only attractions with valid coordinates.
  const locations = useMemo(() => {
    return attractions
      .filter((place) => {
        const latitude = Number(place.latitude ?? place.lat);
        const longitude = Number(
          place.longitude ?? place.lng ?? place.lon
        );

        return (
          Number.isFinite(latitude) &&
          Number.isFinite(longitude) &&
          latitude >= -90 &&
          latitude <= 90 &&
          longitude >= -180 &&
          longitude <= 180 &&
          latitude !== 0 &&
          longitude !== 0
        );
      })
      .map((place, index) => ({
        ...place,
        latitude: Number(place.latitude ?? place.lat),
        longitude: Number(
          place.longitude ?? place.lng ?? place.lon
        ),
        mapKey: place.id ?? `${place.name}-${index}`,
      }));
  }, [attractions]);

  // Available destinations.
  const destinations = useMemo(() => {
    return [
      ...new Set(
        locations
          .map((place) => place.destinationName)
          .filter(Boolean)
      ),
    ].sort();
  }, [locations]);

  // Available categories.
  const categories = useMemo(() => {
    return [
      ...new Set(
        locations
          .map((place) => place.category)
          .filter(Boolean)
      ),
    ].sort();
  }, [locations]);

  // Search and filter attractions.
  const filteredLocations = useMemo(() => {
    return locations.filter((place) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        place.name?.toLowerCase().includes(searchText) ||
        place.description?.toLowerCase().includes(searchText) ||
        place.destinationName?.toLowerCase().includes(searchText);

      const matchesDestination =
        selectedDestination === "All" ||
        place.destinationName === selectedDestination;

      const matchesCategory =
        selectedCategory === "All" ||
        place.category === selectedCategory;

      return (
        matchesSearch &&
        matchesDestination &&
        matchesCategory
      );
    });
  }, [
    locations,
    search,
    selectedDestination,
    selectedCategory,
  ]);

  const defaultCenter = [35.8617, 104.1954];

  function selectPlace(place) {
    setSelectedPlace(place);
  }

  return (
    <div className="travel-map-wrapper">
      <h2 className="travel-map-title">{title}</h2>

      {locations.length === 0 ? (
        <div className="travel-map-empty">
          <p>No attraction coordinates available yet.</p>
          <span>
            Location information will appear here when available.
          </span>
        </div>
      ) : (
        <>
          {/* Search and filters */}
          <div className="travel-map-controls">
            <div className="travel-map-search">
              <span>⌕</span>

              <input
                type="text"
                placeholder="Search attractions, places or cities..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={selectedDestination}
              onChange={(e) => {
                setSelectedDestination(e.target.value);
                setSelectedPlace(null);
              }}
            >
              <option value="All">All destinations</option>

              {destinations.map((destination) => (
                <option key={destination} value={destination}>
                  {destination}
                </option>
              ))}
            </select>

            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedPlace(null);
              }}
            >
              <option value="All">All categories</option>

              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="travel-map-count">
            Showing <strong>{filteredLocations.length}</strong> of{" "}
            <strong>{locations.length}</strong> attractions
          </div>

          {/* Map and attraction results */}
          <div className="travel-map-layout">
            <div className="travel-map-results">
              <h3>Explore Places</h3>

              {filteredLocations.length === 0 ? (
                <div className="travel-map-no-results">
                  No matching attractions found.

                  <button
                    onClick={() => {
                      setSearch("");
                      setSelectedDestination("All");
                      setSelectedCategory("All");
                      setSelectedPlace(null);
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                filteredLocations.map((place) => (
                  <button
                    type="button"
                    key={place.mapKey}
                    className={`travel-map-place ${
                      selectedPlace?.mapKey === place.mapKey
                        ? "active"
                        : ""
                    }`}
                    onClick={() => selectPlace(place)}
                  >
                    <img
                      src={place.img}
                      alt={place.name}
                      className="attraction-thumbnail"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />

                    <div className="travel-map-place-info">
                      <strong>{place.name}</strong>

                      <span>
                        {place.destinationName || "China"}
                      </span>

                      {place.category && (
                        <small>{place.category}</small>
                      )}

                      {place.rating !== null &&
                        place.rating !== undefined &&
                        place.rating !== "" && (
                          <span className="attraction-rating">
                            <span>★</span>{" "}
                            {Number(place.rating).toFixed(1)} / 5
                          </span>
                        )}
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Map */}
            <div className="travel-map-container">
              <MapContainer
                center={defaultCenter}
                zoom={5}
                scrollWheelZoom={true}
                className="travel-map"
                style={{ height, width: "100%" }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <FitMapBounds
                  locations={filteredLocations}
                  selectedPlace={selectedPlace}
                />

                <SelectedMarker
                  selectedPlace={selectedPlace}
                  markerRefs={markerRefs}
                />

                {showRoute && filteredLocations.length > 1 && (
                  <Polyline
                    positions={filteredLocations.map((place) => [
                      place.latitude,
                      place.longitude,
                    ])}
                    pathOptions={{
                      color: "#2563eb",
                      weight: 4,
                      opacity: 0.8,
                    }}
                  />
                )}

                {filteredLocations.map((place) => (
                  <CircleMarker
                    key={place.mapKey}
                    ref={(marker) => {
                      markerRefs.current[place.mapKey] = marker;
                    }}
                    center={[
                      place.latitude,
                      place.longitude,
                    ]}
                    radius={
                      selectedPlace?.mapKey === place.mapKey
                        ? 12
                        : 8
                    }
                    eventHandlers={{
                      click: () => setSelectedPlace(place),
                    }}
                    pathOptions={{
                      color: "#ffffff",
                      fillColor: "#2563eb",
                      fillOpacity: 1,
                      weight: 2,
                    }}
                  >
                    <Popup>
                      <div className="travel-map-popup">
                        {place.img && (
                          <img
                            src={place.img}
                            alt={place.name}
                            style={{
                              width: "100%",
                              height: "110px",
                              objectFit: "cover",
                              borderRadius: "8px",
                            }}
                          />
                        )}

                        <strong>{place.name}</strong>

                        {place.destinationName && (
                          <p>{place.destinationName}</p>
                        )}

                        {place.category && (
                          <p>{place.category}</p>
                        )}

                        {place.rating !== null &&
                          place.rating !== undefined &&
                          place.rating !== "" && (
                            <p>
                              <span style={{ color: "#e5a832" }}>
                                ★
                              </span>{" "}
                              {Number(place.rating).toFixed(1)} / 5
                            </p>
                          )}

                        {place.description && (
                          <p>{place.description}</p>
                        )}

                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Get directions
                        </a>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
              </MapContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
