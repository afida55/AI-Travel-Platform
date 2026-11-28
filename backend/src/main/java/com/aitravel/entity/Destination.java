
package com.aitravel.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "destinations")
public class Destination {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String name;

    @Column(length = 500)
    private String description;

    @Column(length = 255)
    private String img;

    @Column(length = 80)
    private String country = "China";

    private Boolean featured = false;
    private Boolean active = true;
    private Double rating;

    @Column(name = "recommended_days")
    private Integer recommendedDays;

    @Column(name = "price_level", length = 10)
    private String priceLevel;

    @Column(name = "accommodation_min", precision = 10, scale = 2)
    private BigDecimal accommodationMin;

    @Column(name = "accommodation_max", precision = 10, scale = 2)
    private BigDecimal accommodationMax;

    @Column(name = "food_min", precision = 10, scale = 2)
    private BigDecimal foodMin;

    @Column(name = "food_max", precision = 10, scale = 2)
    private BigDecimal foodMax;

    @Column(name = "transport_min", precision = 10, scale = 2)
    private BigDecimal transportMin;

    @Column(name = "transport_max", precision = 10, scale = 2)
    private BigDecimal transportMax;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Transient
    private Long attractionCount;

    @Transient
    private BigDecimal cheapestTicket;

    @Transient
    private BigDecimal mostExpensiveTicket;

    @Transient
    private BigDecimal totalTicketCost;

    @Transient
    private BigDecimal dailyBudgetMin;

    @Transient
    private BigDecimal dailyBudgetMax;

    @Transient
    private BigDecimal estimatedTripMin;

    @Transient
    private BigDecimal estimatedTripMax;

    @Transient
    private BigDecimal averageDailyBudget;

    @Transient
    private BigDecimal averageTripBudget;

    public Destination() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getImg() { return img; }
    public void setImg(String img) { this.img = img; }

    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }

    public Boolean getFeatured() { return featured; }
    public void setFeatured(Boolean featured) { this.featured = featured; }

    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }

    public Double getRating() { return rating; }
    public void setRating(Double rating) { this.rating = rating; }

    public Integer getRecommendedDays() { return recommendedDays; }
    public void setRecommendedDays(Integer recommendedDays) { this.recommendedDays = recommendedDays; }

    public String getPriceLevel() { return priceLevel; }
    public void setPriceLevel(String priceLevel) { this.priceLevel = priceLevel; }

    public BigDecimal getAccommodationMin() { return accommodationMin; }
    public void setAccommodationMin(BigDecimal accommodationMin) { this.accommodationMin = accommodationMin; }

    public BigDecimal getAccommodationMax() { return accommodationMax; }
    public void setAccommodationMax(BigDecimal accommodationMax) { this.accommodationMax = accommodationMax; }

    public BigDecimal getFoodMin() { return foodMin; }
    public void setFoodMin(BigDecimal foodMin) { this.foodMin = foodMin; }

    public BigDecimal getFoodMax() { return foodMax; }
    public void setFoodMax(BigDecimal foodMax) { this.foodMax = foodMax; }

    public BigDecimal getTransportMin() { return transportMin; }
    public void setTransportMin(BigDecimal transportMin) { this.transportMin = transportMin; }

    public BigDecimal getTransportMax() { return transportMax; }
    public void setTransportMax(BigDecimal transportMax) { this.transportMax = transportMax; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public Long getAttractionCount() { return attractionCount; }
    public void setAttractionCount(Long attractionCount) { this.attractionCount = attractionCount; }

    public BigDecimal getCheapestTicket() { return cheapestTicket; }
    public void setCheapestTicket(BigDecimal cheapestTicket) { this.cheapestTicket = cheapestTicket; }

    public BigDecimal getMostExpensiveTicket() { return mostExpensiveTicket; }
    public void setMostExpensiveTicket(BigDecimal mostExpensiveTicket) { this.mostExpensiveTicket = mostExpensiveTicket; }

    public BigDecimal getTotalTicketCost() { return totalTicketCost; }
    public void setTotalTicketCost(BigDecimal totalTicketCost) { this.totalTicketCost = totalTicketCost; }

    public BigDecimal getDailyBudgetMin() { return dailyBudgetMin; }
    public void setDailyBudgetMin(BigDecimal dailyBudgetMin) { this.dailyBudgetMin = dailyBudgetMin; }

    public BigDecimal getDailyBudgetMax() { return dailyBudgetMax; }
    public void setDailyBudgetMax(BigDecimal dailyBudgetMax) { this.dailyBudgetMax = dailyBudgetMax; }

    public BigDecimal getEstimatedTripMin() { return estimatedTripMin; }
    public void setEstimatedTripMin(BigDecimal estimatedTripMin) { this.estimatedTripMin = estimatedTripMin; }

    public BigDecimal getEstimatedTripMax() { return estimatedTripMax; }
    public void setEstimatedTripMax(BigDecimal estimatedTripMax) { this.estimatedTripMax = estimatedTripMax; }

    public BigDecimal getAverageDailyBudget() {
        return averageDailyBudget;
    }

    public void setAverageDailyBudget(BigDecimal averageDailyBudget) {
        this.averageDailyBudget = averageDailyBudget;
    }

    public BigDecimal getAverageTripBudget() {
        return averageTripBudget;
    }

    public void setAverageTripBudget(BigDecimal averageTripBudget) {
        this.averageTripBudget = averageTripBudget;
    }
}
