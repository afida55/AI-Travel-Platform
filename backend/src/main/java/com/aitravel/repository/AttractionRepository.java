
package com.aitravel.repository;

import com.aitravel.entity.Attraction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AttractionRepository extends JpaRepository<Attraction, Long> {

    List<Attraction> findByDestinationIdAndActiveTrue(Long destinationId);

    List<Attraction> findByDestinationIdAndFeaturedTrueAndActiveTrue(Long destinationId);

    @Query("""
        SELECT COUNT(a),
               MIN(a.entryFee),
               MAX(a.entryFee),
               COALESCE(SUM(a.entryFee), 0)
        FROM Attraction a
        WHERE a.destination.id = :destinationId
        AND a.active = true
    """)
    List<Object[]> getCostSummary(@Param("destinationId") Long destinationId);
    boolean existsByDestination_Id(Long destinationId);
}
