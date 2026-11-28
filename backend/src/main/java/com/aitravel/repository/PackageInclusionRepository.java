
package com.aitravel.repository;

import com.aitravel.entity.PackageInclusion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PackageInclusionRepository
        extends JpaRepository<PackageInclusion, Long> {

    List<PackageInclusion> findByTravelPackageId(Long packageId);
}
