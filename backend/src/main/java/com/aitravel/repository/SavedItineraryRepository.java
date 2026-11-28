
package com.aitravel.repository;

import com.aitravel.entity.SavedItinerary;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SavedItineraryRepository
        extends JpaRepository<SavedItinerary, Long> {

    List<SavedItinerary> findAllByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<SavedItinerary> findByIdAndUserId(Long id, Long userId);
}
