package com.aitravel.entity;

import jakarta.persistence.*;

@Entity
@Table(
        name = "wishlist",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_wishlist_user_package",
                        columnNames = {"user_id", "package_id"}
                ),
                @UniqueConstraint(
                        name = "uk_wishlist_user_attraction",
                        columnNames = {"user_id", "attraction_id"}
                )
        }
)
public class Wishlist {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "package_id")
    private Long packageId;

    @Column(name = "attraction_id")
    private Long attractionId;

    public Wishlist() {
    }

    // Package Wishlist item
    public Wishlist(Long userId, Long packageId) {
        this.userId = userId;
        this.packageId = packageId;
        this.attractionId = null;
    }

    // Attraction Wishlist item
    public Wishlist(Long userId, Long attractionId, boolean isAttraction) {
        this.userId = userId;
        this.packageId = null;
        this.attractionId = attractionId;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Long getPackageId() {
        return packageId;
    }

    public void setPackageId(Long packageId) {
        this.packageId = packageId;
    }

    public Long getAttractionId() {
        return attractionId;
    }

    public void setAttractionId(Long attractionId) {
        this.attractionId = attractionId;
    }
}
