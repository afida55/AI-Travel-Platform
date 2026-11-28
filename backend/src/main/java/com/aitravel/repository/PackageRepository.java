
package com.aitravel.repository;

import com.aitravel.entity.TravelPackage;
import java.util.List;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface PackageRepository extends JpaRepository<TravelPackage, Long> {

  @Query("""
        SELECT p FROM TravelPackage p
        WHERE (:type IS NULL OR LOWER(p.type) = LOWER(:type))
        AND (:q IS NULL OR
             LOWER(p.title) LIKE LOWER(CONCAT('%', :q, '%'))
             OR LOWER(p.city) LIKE LOWER(CONCAT('%', :q, '%'))
             OR LOWER(p.tags) LIKE LOWER(CONCAT('%', :q, '%')))
        AND (:destinationId IS NULL OR p.destination.id = :destinationId)
    """)
  List<TravelPackage> search(
          @Param("q") String q,
          @Param("type") String type,
          @Param("destinationId") Long destinationId
  );
}
