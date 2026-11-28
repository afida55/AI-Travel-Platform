
package com.aitravel.controller;

import com.aitravel.entity.Destination;
import com.aitravel.repository.DestinationRepository;
import com.aitravel.repository.AttractionRepository;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@RestController
@RequestMapping("/api/destinations")
public class DestinationController {

    private final DestinationRepository destinationRepository;
    private final AttractionRepository attractionRepository;

    public DestinationController(
            DestinationRepository destinationRepository,
            AttractionRepository attractionRepository) {
        this.destinationRepository = destinationRepository;
        this.attractionRepository = attractionRepository;
    }

    @GetMapping
    public List<Destination> getAllDestinations() {
        List<Destination> destinations =
                destinationRepository.findByActiveTrue();

        return prepareDestinations(destinations);
    }

    @GetMapping("/featured")
    public List<Destination> getFeaturedDestinations() {
        List<Destination> destinations =
                destinationRepository.findByFeaturedTrueAndActiveTrue();

        return prepareDestinations(destinations);
    }

    private List<Destination> prepareDestinations(
            List<Destination> destinations) {

        for (Destination destination : destinations) {

            List<Object[]> results =
                    attractionRepository.getCostSummary(destination.getId());

            Object[] summary = results.get(0);

            long count = ((Number) summary[0]).longValue();

            BigDecimal cheapest = toBigDecimal(summary[1]);
            BigDecimal highest = toBigDecimal(summary[2]);
            BigDecimal ticketTotal = toBigDecimal(summary[3]);

            destination.setAttractionCount(count);
            destination.setCheapestTicket(cheapest);
            destination.setMostExpensiveTicket(highest);
            destination.setTotalTicketCost(ticketTotal);

            // Calculate daily expenses
            BigDecimal dailyMin =
                    safe(destination.getAccommodationMin())
                            .add(safe(destination.getFoodMin()))
                            .add(safe(destination.getTransportMin()));

            BigDecimal dailyMax =
                    safe(destination.getAccommodationMax())
                            .add(safe(destination.getFoodMax()))
                            .add(safe(destination.getTransportMax()));

            destination.setDailyBudgetMin(dailyMin);
            destination.setDailyBudgetMax(dailyMax);

            // Calculate price level from average daily budget
            BigDecimal averageDailyBudget = dailyMin.add(dailyMax)
                    .divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
            destination.setAverageDailyBudget(averageDailyBudget);

            String priceLevel;

            if (averageDailyBudget.compareTo(new BigDecimal("150")) < 0) {
                priceLevel = "¥";
            } else if (averageDailyBudget.compareTo(new BigDecimal("300")) < 0) {
                priceLevel = "¥¥";
            } else if (averageDailyBudget.compareTo(new BigDecimal("500")) < 0) {
                priceLevel = "¥¥¥";
            } else {
                priceLevel = "¥¥¥¥";
            }

            destination.setPriceLevel(priceLevel);

            // Calculate estimated total trip budget
            int days = destination.getRecommendedDays() == null
                    ? 0 : destination.getRecommendedDays();

            BigDecimal tripMin = dailyMin
                    .multiply(BigDecimal.valueOf(days))
                    .add(ticketTotal);

            BigDecimal tripMax = dailyMax
                    .multiply(BigDecimal.valueOf(days))
                    .add(ticketTotal);

            destination.setEstimatedTripMin(tripMin);
            destination.setEstimatedTripMax(tripMax);
        }

        return destinations;
    }

    private BigDecimal safe(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }

        if (value instanceof BigDecimal) {
            return (BigDecimal) value;
        }

        return new BigDecimal(value.toString());
    }
}
