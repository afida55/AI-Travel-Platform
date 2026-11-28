
package com.aitravel.repository;

import com.aitravel.entity.PackageAttraction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PackageAttractionRepository
        extends JpaRepository<PackageAttraction, Long> {

    List<PackageAttraction> findByTravelPackageIdOrderByDayNumberAscDisplayOrderAsc(
            Long packageId
    );

    List<PackageAttraction> findByAttractionId(Long attractionId);

    void deleteByTravelPackageId(Long packageId);
}
