
package com.aitravel.service;

import com.aitravel.dto.Dtos.PlanResponse;
import com.aitravel.dto.Dtos.SavedItineraryResponse;
import com.aitravel.entity.SavedItinerary;
import com.aitravel.entity.User;
import com.aitravel.repository.SavedItineraryRepository;
import com.aitravel.repository.UserRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SavedItineraryService {

    private final SavedItineraryRepository itineraryRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    public SavedItineraryService(
            SavedItineraryRepository itineraryRepository,
            UserRepository userRepository,
            ObjectMapper objectMapper
    ) {
        this.itineraryRepository = itineraryRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
    }

    // Save a newly generated itinerary
    @Transactional
    public SavedItinerary save(String username, PlanResponse plan) {

        User user = userRepository.findByName(username)
                .orElseThrow(() ->
                        new IllegalStateException("Logged-in user not found"));

        try {
            SavedItinerary saved = new SavedItinerary();

            saved.setUser(user);
            saved.setDestination(plan.destination());
            saved.setDays(plan.days());
            saved.setBudget(plan.budget());
            saved.setSource(plan.source());
            saved.setSummary(plan.summary());
            saved.setPlanJson(objectMapper.writeValueAsString(plan));

            return itineraryRepository.save(saved);

        } catch (JsonProcessingException e) {
            throw new IllegalStateException(
                    "Could not save itinerary details", e);
        }
    }

    // Retrieve all itineraries belonging to the logged-in user
    @Transactional(readOnly = true)
    public List<SavedItineraryResponse> getMyItineraries(
            String username
    ) {
        User user = userRepository.findByName(username)
                .orElseThrow(() ->
                        new IllegalStateException("User not found"));

        return itineraryRepository
                .findAllByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Retrieve one itinerary belonging to the logged-in user
    @Transactional(readOnly = true)
    public SavedItineraryResponse getMyItinerary(
            String username,
            Long itineraryId
    ) {
        User user = userRepository.findByName(username)
                .orElseThrow(() ->
                        new IllegalStateException("User not found"));

        SavedItinerary saved = itineraryRepository
                .findByIdAndUserId(itineraryId, user.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Itinerary not found"));

        return toResponse(saved);
    }

    // Convert the database entity into a response DTO
    private SavedItineraryResponse toResponse(SavedItinerary saved) {
        try {
            PlanResponse plan = objectMapper.readValue(
                    saved.getPlanJson(),
                    PlanResponse.class
            );

            return new SavedItineraryResponse(
                    saved.getId(),
                    saved.getDestination(),
                    saved.getDays(),
                    saved.getBudget(),
                    saved.getSource(),
                    saved.getSummary(),
                    saved.getCreatedAt(),
                    plan
            );

        } catch (JsonProcessingException e) {
            throw new IllegalStateException(
                    "Could not read saved itinerary", e);
        }
    }
}
