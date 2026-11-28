
package com.aitravel.controller;

import com.aitravel.dto.Dtos.WishlistItemDto;
import com.aitravel.entity.Wishlist;
import com.aitravel.service.WishlistService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    // Get packages and attractions
    @GetMapping
    public ResponseEntity<List<WishlistItemDto>> getWishlist(
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                wishlistService.getWishlist(authentication.getName())
        );
    }

    // Add package
    @PostMapping("/{packageId}")
    public ResponseEntity<Wishlist> addToWishlist(
            Authentication authentication,
            @PathVariable Long packageId
    ) {
        return ResponseEntity.ok(
                wishlistService.addToWishlist(
                        authentication.getName(),
                        packageId
                )
        );
    }

    // Remove package
    @DeleteMapping("/{packageId}")
    public ResponseEntity<Void> removeFromWishlist(
            Authentication authentication,
            @PathVariable Long packageId
    ) {
        wishlistService.removeFromWishlist(
                authentication.getName(),
                packageId
        );

        return ResponseEntity.noContent().build();
    }

    // Check package
    @GetMapping("/check/{packageId}")
    public ResponseEntity<Boolean> checkWishlist(
            Authentication authentication,
            @PathVariable Long packageId
    ) {
        return ResponseEntity.ok(
                wishlistService.isInWishlist(
                        authentication.getName(),
                        packageId
                )
        );
    }

    // Add attraction
    @PostMapping("/attractions/{attractionId}")
    public ResponseEntity<Wishlist> addAttractionToWishlist(
            Authentication authentication,
            @PathVariable Long attractionId
    ) {
        return ResponseEntity.ok(
                wishlistService.addAttractionToWishlist(
                        authentication.getName(),
                        attractionId
                )
        );
    }

    // Remove attraction
    @DeleteMapping("/attractions/{attractionId}")
    public ResponseEntity<Void> removeAttractionFromWishlist(
            Authentication authentication,
            @PathVariable Long attractionId
    ) {
        wishlistService.removeAttractionFromWishlist(
                authentication.getName(),
                attractionId
        );

        return ResponseEntity.noContent().build();
    }

    // Check attraction
    @GetMapping("/check/attractions/{attractionId}")
    public ResponseEntity<Boolean> checkAttractionWishlist(
            Authentication authentication,
            @PathVariable Long attractionId
    ) {
        return ResponseEntity.ok(
                wishlistService.isAttractionInWishlist(
                        authentication.getName(),
                        attractionId
                )
        );
    }
}
