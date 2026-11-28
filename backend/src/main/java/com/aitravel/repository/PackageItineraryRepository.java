
package com.aitravel.repository;

import com.aitravel.entity.PackageItinerary;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PackageItineraryRepository
        extends JpaRepository<PackageItinerary, Long> {

    List<PackageItinerary> findByTravelPackageIdOrderByDayNumberAsc(Long packageId);
}
