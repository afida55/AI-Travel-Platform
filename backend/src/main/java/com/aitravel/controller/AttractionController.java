package com.aitravel.controller;

import com.aitravel.entity.Attraction;
import com.aitravel.repository.AttractionRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/attractions")
public class AttractionController {

    private final AttractionRepository attractionRepository;

    public AttractionController(AttractionRepository attractionRepository) {
        this.attractionRepository = attractionRepository;
    }

    @GetMapping("/destination/{destinationId}")
    public List<Attraction> getAttractionsByDestination(
            @PathVariable Long destinationId) {
        return attractionRepository
                .findByDestinationIdAndActiveTrue(destinationId);
    }

    @GetMapping("/destination/{destinationId}/featured")
    public List<Attraction> getFeaturedAttractionsByDestination(
            @PathVariable Long destinationId) {
        return attractionRepository
                .findByDestinationIdAndFeaturedTrueAndActiveTrue(destinationId);
    }

    @GetMapping("/{id}")
    public Attraction getAttractionById(@PathVariable Long id) {
        return attractionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Attraction not found"));
    }
}