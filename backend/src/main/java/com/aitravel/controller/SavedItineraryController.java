
package com.aitravel.controller;

import com.aitravel.dto.Dtos.SavedItineraryResponse;
import com.aitravel.service.SavedItineraryService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/itineraries")
public class SavedItineraryController {

    private final SavedItineraryService savedItineraryService;

    public SavedItineraryController(
            SavedItineraryService savedItineraryService
    ) {
        this.savedItineraryService = savedItineraryService;
    }

    // Get all saved itineraries for the logged-in user
    @GetMapping
    public List<SavedItineraryResponse> getMyItineraries(
            Authentication authentication
    ) {
        return savedItineraryService.getMyItineraries(
                authentication.getName()
        );
    }

    // Get one saved itinerary by ID
    @GetMapping("/{id}")
    public SavedItineraryResponse getMyItinerary(
            @PathVariable Long id,
            Authentication authentication
    ) {
        return savedItineraryService.getMyItinerary(
                authentication.getName(),
                id
        );
    }
}
