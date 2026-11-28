
package com.aitravel.service;

import com.aitravel.entity.Attraction;
import com.aitravel.entity.Destination;
import com.aitravel.repository.AttractionRepository;
import com.aitravel.repository.DestinationRepository;

import com.fasterxml.jackson.databind.JsonNode;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.Arrays;
import java.util.stream.Collectors;

@Service
public class BravePlaceService {

    private final AttractionRepository attractionRepository;
    private final DestinationRepository destinationRepository;
    private final RestClient restClient;
    private final String apiKey;

    public BravePlaceService(
            AttractionRepository attractionRepository,
            DestinationRepository destinationRepository,
            @Value("${brave.api-key:}") String apiKey) {

        this.attractionRepository = attractionRepository;
        this.destinationRepository = destinationRepository;
        this.apiKey = apiKey;

        this.restClient = RestClient.builder()
                .baseUrl("https://api.search.brave.com")
                .build();
    }

    public GeocodeSummary fillMissingCoordinates(Long destinationId) {

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                    "Brave API key is missing. Configure BRAVE_API_KEY."
            );
        }

        Destination destination = destinationRepository.findById(destinationId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Destination not found.")
                );

        List<Attraction> attractions =
                attractionRepository.findByDestinationIdAndActiveTrue(destinationId);

        int updated = 0;
        int skipped = 0;
        int notFound = 0;

        List<String> messages = new ArrayList<>();

        for (Attraction attraction : attractions) {

            // Never overwrite existing coordinates
            if (attraction.getLatitude() != null &&
                    attraction.getLongitude() != null) {
                skipped++;
                continue;
            }

            JsonNode response = searchPlace(
                    attraction.getName(),
                    destination.getName(),
                    destination.getCountry()
            );

            JsonNode match = findMatchingPlace(
                    response.path("results"),
                    attraction.getName()
            );

            if (match == null) {
                notFound++;
                messages.add("No confident match: " + attraction.getName());
                continue;
            }

            JsonNode coordinates = match.path("coordinates");

            if (!coordinates.isArray() || coordinates.size() < 2 ||
                    !coordinates.get(0).isNumber() ||
                    !coordinates.get(1).isNumber()) {
                notFound++;
                messages.add("Invalid coordinates: " + attraction.getName());
                continue;
            }

            double latitude = coordinates.get(0).asDouble();
            double longitude = coordinates.get(1).asDouble();

            if (latitude < -90 || latitude > 90 ||
                    longitude < -180 || longitude > 180) {
                notFound++;
                messages.add("Invalid location: " + attraction.getName());
                continue;
            }

            attraction.setLatitude(latitude);
            attraction.setLongitude(longitude);

            attractionRepository.save(attraction);

            updated++;
            messages.add("Updated: " + attraction.getName());
        }

        return new GeocodeSummary(
                destination.getName(),
                updated,
                skipped,
                notFound,
                messages
        );
    }

    private JsonNode searchPlace(
            String attractionName,
            String city,
            String country) {

        String location = city + " " + country;

        return restClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/res/v1/local/place_search")
                        .queryParam("q", attractionName)
                        .queryParam("location", location)
                        .queryParam("count", 5)
                        .queryParam("search_lang", "en")
                        .build())
                .header("X-Subscription-Token", apiKey)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(JsonNode.class);
    }

    private JsonNode findMatchingPlace(
            JsonNode results,
            String attractionName) {

        if (!results.isArray()) {
            return null;
        }

        JsonNode bestMatch = null;
        double bestScore = 0;

        for (JsonNode result : results) {

            String title = result.path("title").asText("");

            double score = calculateMatchScore(attractionName, title);

            if (score > bestScore) {
                bestScore = score;
                bestMatch = result;
            }
        }

        // Only accept reasonably confident name matches
        return bestScore >= 0.75 ? bestMatch : null;
    }

    private double calculateMatchScore(String expected, String actual) {

        String first = normalize(expected);
        String second = normalize(actual);

        if (first.isEmpty() || second.isEmpty()) {
            return 0;
        }

        if (first.equals(second)) {
            return 1.0;
        }

        if (first.contains(second) || second.contains(first)) {
            return 0.9;
        }

        Set<String> firstWords = words(first);
        Set<String> secondWords = words(second);

        Set<String> common = new HashSet<>(firstWords);
        common.retainAll(secondWords);

        if (common.size() < 2) {
            return 0;
        }

        return (double) common.size() /
                Math.min(firstWords.size(), secondWords.size());
    }

    private String normalize(String value) {
        return value.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9 ]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private Set<String> words(String value) {
        return Arrays.stream(value.split(" "))
                .filter(word -> !word.isBlank())
                .collect(Collectors.toSet());
    }

    public record GeocodeSummary(
            String destination,
            int updated,
            int skipped,
            int notFound,
            List<String> messages
    ) {
    }
}
