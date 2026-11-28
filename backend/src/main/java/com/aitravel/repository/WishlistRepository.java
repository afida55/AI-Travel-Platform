package com.aitravel.repository;

import com.aitravel.entity.Wishlist;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WishlistRepository extends JpaRepository<Wishlist, Long> {

    List<Wishlist> findByUserId(Long userId);

    // Package Wishlist
    Optional<Wishlist> findByUserIdAndPackageId(
            Long userId,
            Long packageId
    );

    boolean existsByUserIdAndPackageId(
            Long userId,
            Long packageId
    );

    void deleteByUserIdAndPackageId(
            Long userId,
            Long packageId
    );

    // Attraction Wishlist
    Optional<Wishlist> findByUserIdAndAttractionId(
            Long userId,
            Long attractionId
    );

    boolean existsByUserIdAndAttractionId(
            Long userId,
            Long attractionId
    );

    void deleteByUserIdAndAttractionId(
            Long userId,
            Long attractionId
    );
}
