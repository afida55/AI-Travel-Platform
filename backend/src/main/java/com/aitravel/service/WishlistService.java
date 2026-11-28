
package com.aitravel.service;

import com.aitravel.dto.Dtos.WishlistItemDto;
import com.aitravel.entity.User;
import com.aitravel.entity.Wishlist;
import com.aitravel.entity.TravelPackage;
import com.aitravel.entity.Attraction;

import com.aitravel.repository.PackageRepository;
import com.aitravel.repository.UserRepository;
import com.aitravel.repository.WishlistRepository;
import com.aitravel.repository.AttractionRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class WishlistService {

    private final WishlistRepository wishlistRepository;
    private final UserRepository userRepository;
    private final PackageRepository packageRepository;
    private final AttractionRepository attractionRepository;

    public WishlistService(
            WishlistRepository wishlistRepository,
            UserRepository userRepository,
            PackageRepository packageRepository,
            AttractionRepository attractionRepository
    ) {
        this.wishlistRepository = wishlistRepository;
        this.userRepository = userRepository;
        this.packageRepository = packageRepository;
        this.attractionRepository = attractionRepository;
    }

    private User getUser(String username) {
        return userRepository.findByName(username)
                .orElseThrow(() ->
                        new RuntimeException("User not found")
                );
    }

    // Get both packages and attractions
    @Transactional(readOnly = true)
    public List<WishlistItemDto> getWishlist(String username) {

        User user = getUser(username);

        List<Wishlist> items =
                wishlistRepository.findByUserId(user.getId());

        return items.stream()
                .map(item -> {

                    // Package item
                    if (item.getPackageId() != null) {

                        TravelPackage pkg = packageRepository
                                .findById(item.getPackageId())
                                .orElse(null);

                        if (pkg == null) return null;

                        return new WishlistItemDto(
                                pkg.getId(),
                                "PACKAGE",
                                pkg.getId(),
                                pkg.getTitle(),
                                pkg.getCity(),
                                pkg.getType(),
                                pkg.getDays(),
                                BigDecimal.valueOf(pkg.getPrice()),
                                pkg.getRating(),
                                pkg.getDescription(),
                                pkg.getImg(),
                                null,
                                null,
                                pkg.getDays() + " days",
                                null
                        );
                    }

                    // Attraction item
                    if (item.getAttractionId() != null) {

                        Attraction attraction = attractionRepository
                                .findById(item.getAttractionId())
                                .orElse(null);

                        if (attraction == null) return null;

                        return new WishlistItemDto(
                                attraction.getId(),
                                "ATTRACTION",
                                attraction.getId(),
                                attraction.getName(),
                                attraction.getDestination().getName(),
                                "Attraction",
                                0,
                                attraction.getEntryFee(),
                                attraction.getRating() == null
                                        ? 0.0
                                        : attraction.getRating().doubleValue(),
                                attraction.getDescription(),
                                attraction.getImg(),
                                attraction.getCategory(),
                                attraction.getAddress(),
                                attraction.getVisitingDuration(),
                                attraction.getCurrency()
                        );
                    }

                    return null;
                })
                .filter(item -> item != null)
                .toList();
    }

    // Add package
    @Transactional
    public Wishlist addToWishlist(
            String username,
            Long packageId
    ) {

        User user = getUser(username);

        if (!packageRepository.existsById(packageId)) {
            throw new RuntimeException("Travel package not found");
        }

        Long userId = user.getId();

        if (wishlistRepository.existsByUserIdAndPackageId(
                userId, packageId
        )) {
            return wishlistRepository
                    .findByUserIdAndPackageId(userId, packageId)
                    .orElseThrow();
        }

        return wishlistRepository.save(
                new Wishlist(userId, packageId)
        );
    }

    // Remove package
    @Transactional
    public void removeFromWishlist(
            String username,
            Long packageId
    ) {
        User user = getUser(username);

        wishlistRepository.deleteByUserIdAndPackageId(
                user.getId(),
                packageId
        );
    }

    // Check package
    @Transactional(readOnly = true)
    public boolean isInWishlist(
            String username,
            Long packageId
    ) {
        User user = getUser(username);

        return wishlistRepository.existsByUserIdAndPackageId(
                user.getId(),
                packageId
        );
    }

    // Add attraction
    @Transactional
    public Wishlist addAttractionToWishlist(
            String username,
            Long attractionId
    ) {

        User user = getUser(username);

        if (!attractionRepository.existsById(attractionId)) {
            throw new RuntimeException("Attraction not found");
        }

        Long userId = user.getId();

        if (wishlistRepository.existsByUserIdAndAttractionId(
                userId, attractionId
        )) {
            return wishlistRepository
                    .findByUserIdAndAttractionId(userId, attractionId)
                    .orElseThrow();
        }

        return wishlistRepository.save(
                new Wishlist(userId, attractionId, true)
        );
    }

    // Remove attraction
    @Transactional
    public void removeAttractionFromWishlist(
            String username,
            Long attractionId
    ) {
        User user = getUser(username);

        wishlistRepository.deleteByUserIdAndAttractionId(
                user.getId(),
                attractionId
        );
    }

    // Check attraction
    @Transactional(readOnly = true)
    public boolean isAttractionInWishlist(
            String username,
            Long attractionId
    ) {
        User user = getUser(username);

        return wishlistRepository.existsByUserIdAndAttractionId(
                user.getId(),
                attractionId
        );
    }
}
