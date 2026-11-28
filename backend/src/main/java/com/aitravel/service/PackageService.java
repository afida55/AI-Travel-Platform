
package com.aitravel.service;

import static com.aitravel.dto.Dtos.*;

import com.aitravel.entity.TravelPackage;
import com.aitravel.entity.Destination;
import com.aitravel.entity.Attraction;
import com.aitravel.entity.PackageAttraction;

import com.aitravel.exception.ApiException;
import com.aitravel.repository.PackageRepository;
import com.aitravel.repository.DestinationRepository;
import com.aitravel.repository.AttractionRepository;
import com.aitravel.repository.PackageAttractionRepository;
import com.aitravel.repository.PackageInclusionRepository;
import com.aitravel.repository.PackageItineraryRepository;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PackageService {

  private final PackageRepository repo;
  private final DestinationRepository destinations;
  private final AttractionRepository attractions;
  private final PackageAttractionRepository packageAttractions;
  private final PackageInclusionRepository packageInclusions;
  private final PackageItineraryRepository packageItinerary;

  public PackageService(
          PackageRepository repo,
          DestinationRepository destinations,
          AttractionRepository attractions,
          PackageAttractionRepository packageAttractions,
          PackageInclusionRepository packageInclusions,
          PackageItineraryRepository packageItinerary
  ) {
    this.repo = repo;
    this.destinations = destinations;
    this.attractions = attractions;
    this.packageAttractions = packageAttractions;
    this.packageInclusions = packageInclusions;
    this.packageItinerary = packageItinerary;
  }

  public PackageDto toDto(TravelPackage p) {

    List<String> tags = p.getTags() == null || p.getTags().isBlank()
            ? List.of()
            : List.of(p.getTags().split(","));

    // Get all attractions assigned to this package.
    List<PackageAttraction> assignedAttractions =
            packageAttractions
                    .findByTravelPackageIdOrderByDayNumberAscDisplayOrderAsc(
                            p.getId()
                    );

    // Calculate actual attraction admission fees.
    BigDecimal attractionTicketPrice =
            calculateAttractionTicketPrice(assignedAttractions);

    List<PackageAttractionDto> attractionDtos =
            assignedAttractions.stream()
                    .map(pa -> new PackageAttractionDto(
                            pa.getId(),
                            pa.getAttraction().getId(),
                            pa.getAttraction().getName(),
                            pa.getAttraction().getCategory(),
                            pa.getAttraction().getDescription(),
                            pa.getAttraction().getImg(),
                            pa.getDayNumber(),
                            pa.getDisplayOrder()
                    ))
                    .toList();

    List<PackageItineraryDto> itineraryDtos =
            packageItinerary
                    .findByTravelPackageIdOrderByDayNumberAsc(p.getId())
                    .stream()
                    .map(day -> new PackageItineraryDto(
                            day.getId(),
                            day.getDayNumber(),
                            day.getTitle(),
                            day.getDescription()
                    ))
                    .toList();

    List<PackageInclusionDto> inclusionDtos =
            packageInclusions
                    .findByTravelPackageId(p.getId())
                    .stream()
                    .map(item -> {

                      // Use the calculated amount for attraction tickets.
                      // Preserve stored prices for all other inclusions.
                      BigDecimal price = isAttractionTicketItem(
                              item.getItemName()
                      )
                              ? attractionTicketPrice
                              : item.getPrice();

                      return new PackageInclusionDto(
                              item.getId(),
                              item.getItemType(),
                              item.getItemName(),
                              item.getDescription(),
                              price,
                              item.isIncluded()
                      );
                    })
                    .toList();

    return new PackageDto(
            p.getId(),
            p.getTitle(),
            p.getCity(),
            p.getType(),
            p.getDays(),
            p.getPrice(),
            p.getRating(),
            p.getDiscountPercentage(),
            tags,
            p.getHue(),
            p.getDescription(),
            p.getImg(),
            attractionDtos,
            itineraryDtos,
            inclusionDtos
    );
  }

  // Calculate ticket prices from the attractions assigned to a package.
  private BigDecimal calculateAttractionTicketPrice(
          List<PackageAttraction> assignments
  ) {

    if (assignments == null || assignments.isEmpty()) {
      return null;
    }

    BigDecimal total = BigDecimal.ZERO;

    for (PackageAttraction assignment : assignments) {

      Attraction attraction = assignment.getAttraction();

      // Do not display an incomplete ticket total.
      if (attraction == null || attraction.getEntryFee() == null) {
        return null;
      }

      // Avoid adding prices from different currencies.
      if (!"CNY".equalsIgnoreCase(attraction.getCurrency())) {
        return null;
      }

      total = total.add(attraction.getEntryFee());
    }

    return total;
  }

  // Identify the attraction admission inclusion by its name.
  private boolean isAttractionTicketItem(String itemName) {

    if (itemName == null) {
      return false;
    }

    String normalized = itemName.toLowerCase(Locale.ROOT);

    return normalized.contains("attraction")
            && normalized.contains("ticket");
  }

  @Transactional(readOnly = true)
  public List<PackageDto> search(
          String q,
          String type,
          Long destinationId
  ) {
    return repo.search(blank(q), blank(type), destinationId)
            .stream()
            .map(this::toDto)
            .toList();
  }

  @Transactional(readOnly = true)
  public PackageDto get(Long id) {
    return toDto(find(id));
  }

  public TravelPackage find(Long id) {
    return repo.findById(id)
            .orElseThrow(() ->
                    new ApiException(404, "Trip not found")
            );
  }

  @Transactional
  public PackageDto save(Long id, PackageForm f) {

    TravelPackage p = id == null
            ? new TravelPackage()
            : find(id);

    String city = f.city().trim();

    Destination destination = destinations.findByNameIgnoreCase(city)
            .orElseThrow(() ->
                    new ApiException(
                            404,
                            "Destination not found: " + city
                    )
            );

    p.setTitle(f.title().trim());
    p.setCity(destination.getName());
    p.setDestination(destination);
    p.setType(f.type() == null ? "Tour" : f.type());
    p.setDays(f.days());
    p.setPrice(f.price());

    if (f.rating() != null) {
      p.setRating(f.rating());
    }

    // Save the individual discount for this package.
    // If omitted during an update, preserve its existing discount.
    if (f.discountPercentage() != null) {
      p.setDiscountPercentage(f.discountPercentage());
    }

    if (f.tags() != null) {
      p.setTags(String.join(",", f.tags()));
    }

    if (f.hue() != null) {
      p.setHue(f.hue());
    }

    p.setDescription(f.desc());
    p.setImg(f.img());

    TravelPackage saved = repo.save(p);

    // Update attraction assignments only when the field is provided.
    if (f.attractions() != null) {

      Set<Long> selectedIds = new HashSet<>();

      for (PackageAttractionForm assignment : f.attractions()) {

        Long attractionId = assignment.attractionId();

        if (!selectedIds.add(attractionId)) {
          throw new ApiException(
                  400,
                  "Duplicate attraction ID: " + attractionId
          );
        }

        if (assignment.dayNumber() > saved.getDays()) {
          throw new ApiException(
                  400,
                  "Attraction day number cannot exceed package duration"
          );
        }

        Attraction attraction = attractions.findById(attractionId)
                .orElseThrow(() ->
                        new ApiException(
                                404,
                                "Attraction not found: " + attractionId
                        )
                );

        if (!attraction.getDestination().getId()
                .equals(destination.getId())) {
          throw new ApiException(
                  400,
                  "Attraction does not belong to destination: "
                          + attraction.getName()
          );
        }
      }

      packageAttractions.deleteByTravelPackageId(saved.getId());

      List<PackageAttraction> assignments =
              f.attractions().stream()
                      .map(form -> {

                        Attraction attraction =
                                attractions.findById(form.attractionId())
                                        .orElseThrow(() ->
                                                new ApiException(
                                                        404,
                                                        "Attraction not found: "
                                                                + form.attractionId()
                                                )
                                        );

                        PackageAttraction pa = new PackageAttraction();
                        pa.setTravelPackage(saved);
                        pa.setAttraction(attraction);
                        pa.setDayNumber(form.dayNumber());
                        pa.setDisplayOrder(form.displayOrder());

                        return pa;
                      })
                      .toList();

      packageAttractions.saveAll(assignments);
    }

    return toDto(saved);
  }

  @Transactional
  public void delete(Long id) {
    find(id);
    repo.deleteById(id);
  }

  private static String blank(String s) {
    return s == null || s.isBlank() ? null : s.trim();
  }
}
