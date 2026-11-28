
package com.aitravel.controller;

import static com.aitravel.dto.Dtos.*;

import com.aitravel.entity.Attraction;
import com.aitravel.entity.Destination;
import com.aitravel.exception.ApiException;
import com.aitravel.repository.*;
import com.aitravel.service.*;

import jakarta.validation.Valid;

import java.util.*;
import java.math.BigDecimal;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import com.aitravel.entity.Payment;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

  private final PackageService packages;
  private final BookingService orders;
  private final PackageRepository packageRepo;
  private final BookingRepository bookingRepo;
  private final UserRepository userRepo;
  private final PaymentRepository paymentRepo;
  private final DestinationRepository destinationRepo;
  private final AttractionRepository attractionRepo;
  private final PackageAttractionRepository packageAttractionRepo;

  public AdminController(
          PackageService packages,
          BookingService orders,
          PackageRepository packageRepo,
          BookingRepository bookingRepo,
          UserRepository userRepo,
          PaymentRepository paymentRepo,
          DestinationRepository destinationRepo,
          AttractionRepository attractionRepo,
          PackageAttractionRepository packageAttractionRepo) {

    this.packages = packages;
    this.orders = orders;
    this.packageRepo = packageRepo;
    this.bookingRepo = bookingRepo;
    this.userRepo = userRepo;
    this.paymentRepo = paymentRepo;
    this.destinationRepo = destinationRepo;
    this.attractionRepo = attractionRepo;
    this.packageAttractionRepo = packageAttractionRepo;
  }

  // ---------------- PACKAGES ----------------

  @PostMapping("/packages")
  public PackageDto create(@Valid @RequestBody PackageForm f) {
    return packages.save(null, f);
  }

  @PutMapping("/packages/{id}")
  public PackageDto update(
          @PathVariable Long id,
          @Valid @RequestBody PackageForm f) {
    return packages.save(id, f);
  }

  @DeleteMapping("/packages/{id}")
  public Map<String, Boolean> delete(@PathVariable Long id) {
    packages.delete(id);
    return Map.of("deleted", true);
  }

  // ---------------- ORDERS ----------------

  @GetMapping("/orders")
  public List<OrderDto> allOrders() {
    return orders.all();
  }

  @PutMapping("/orders/{id}/status")
  public OrderDto status(
          @PathVariable Long id,
          @Valid @RequestBody StatusRequest r) {
    return orders.setStatus(id, r.status());
  }

  // ---------------- USERS ----------------

  @GetMapping("/users")
  public List<UserDto> users() {
    return userRepo.findAll()
            .stream()
            .map(u -> new UserDto(
                    u.getId(),
                    u.getName(),
                    u.getRole()
            ))
            .toList();
  }

  @PutMapping("/users/{id}/role")
  public UserDto updateUserRole(
          @PathVariable Long id,
          @RequestBody RoleRequest request,
          Authentication authentication) {

    String newRole = request.role() == null
            ? ""
            : request.role().trim().toUpperCase(Locale.ROOT);

    if (!newRole.equals("USER") && !newRole.equals("ADMIN")) {
      throw new ApiException(400, "Invalid role. Use USER or ADMIN.");
    }

    com.aitravel.entity.User user = userRepo.findById(id)
            .orElseThrow(() -> new ApiException(404, "User not found."));

    if (user.getName().equals(authentication.getName())
            && !newRole.equals("ADMIN")) {
      throw new ApiException(400, "You cannot remove your own admin access.");
    }

    if (user.getRole().equalsIgnoreCase("ADMIN")
            && newRole.equals("USER")
            && userRepo.countByRoleIgnoreCase("ADMIN") <= 1) {
      throw new ApiException(400, "You cannot demote the last administrator.");
    }

    user.setRole(newRole);
    userRepo.save(user);

    return new UserDto(user.getId(), user.getName(), user.getRole());
  }

  // ---------------- DESTINATIONS ----------------

  @GetMapping("/destinations")
  public List<DestinationDto> allDestinations() {
    return destinationRepo.findAll()
            .stream()
            .map(this::toDestinationDto)
            .toList();
  }

  @PostMapping("/destinations")
  public DestinationDto createDestination(
          @Valid @RequestBody DestinationForm form) {

    checkDestinationName(form.name(), null);

    Destination destination = new Destination();
    applyDestinationForm(destination, form);

    return toDestinationDto(destinationRepo.save(destination));
  }

  @PutMapping("/destinations/{id}")
  public DestinationDto updateDestination(
          @PathVariable Long id,
          @Valid @RequestBody DestinationForm form) {

    Destination destination = destinationRepo.findById(id)
            .orElseThrow(() -> new ApiException(404, "Destination not found."));

    checkDestinationName(form.name(), id);
    applyDestinationForm(destination, form);

    return toDestinationDto(destinationRepo.save(destination));
  }

  @DeleteMapping("/destinations/{id}")
  public Map<String, Boolean> deleteDestination(@PathVariable Long id) {

    Destination destination = destinationRepo.findById(id)
            .orElseThrow(() -> new ApiException(404, "Destination not found."));

    if (attractionRepo.existsByDestination_Id(id)) {
      throw new ApiException(
              409,
              "Cannot delete this destination because it still has attractions. Deactivate it instead."
      );
    }

    destinationRepo.delete(destination);
    return Map.of("deleted", true);
  }

  private void checkDestinationName(String name, Long currentId) {
    destinationRepo.findByNameIgnoreCase(name.trim())
            .filter(existing -> !existing.getId().equals(currentId))
            .ifPresent(existing -> {
              throw new ApiException(409, "A destination with this name already exists.");
            });
  }

  private void applyDestinationForm(
          Destination destination,
          DestinationForm form) {

    destination.setName(form.name().trim());
    destination.setCountry(form.country());
    destination.setDescription(form.description());
    destination.setImg(form.img());
    destination.setFeatured(Boolean.TRUE.equals(form.featured()));
    destination.setActive(form.active() == null || form.active());
    destination.setRating(form.rating());
    destination.setRecommendedDays(form.recommendedDays());
    destination.setAccommodationMin(form.accommodationMin());
    destination.setAccommodationMax(form.accommodationMax());
    destination.setFoodMin(form.foodMin());
    destination.setFoodMax(form.foodMax());
    destination.setTransportMin(form.transportMin());
    destination.setTransportMax(form.transportMax());
  }

  private DestinationDto toDestinationDto(Destination d) {
    return new DestinationDto(
            d.getId(),
            d.getName(),
            d.getCountry(),
            d.getDescription(),
            d.getImg(),
            d.getFeatured(),
            d.getActive(),
            d.getRating(),
            d.getRecommendedDays(),
            d.getPriceLevel(),
            d.getAccommodationMin(),
            d.getAccommodationMax(),
            d.getFoodMin(),
            d.getFoodMax(),
            d.getTransportMin(),
            d.getTransportMax()
    );
  }

  // ---------------- ATTRACTIONS ----------------

  @GetMapping("/attractions")
  public List<AttractionDto> allAttractions() {
    return attractionRepo.findAll()
            .stream()
            .map(this::toAttractionDto)
            .toList();
  }

  @PostMapping("/attractions")
  public AttractionDto createAttraction(
          @Valid @RequestBody AttractionForm form) {

    Attraction attraction = new Attraction();
    applyAttractionForm(attraction, form);

    return toAttractionDto(attractionRepo.save(attraction));
  }

  @PutMapping("/attractions/{id}")
  public AttractionDto updateAttraction(
          @PathVariable Long id,
          @Valid @RequestBody AttractionForm form) {

    Attraction attraction = attractionRepo.findById(id)
            .orElseThrow(() -> new ApiException(404, "Attraction not found."));

    applyAttractionForm(attraction, form);

    return toAttractionDto(attractionRepo.save(attraction));
  }

  @DeleteMapping("/attractions/{id}")
  public Map<String, Boolean> deleteAttraction(@PathVariable Long id) {

    Attraction attraction = attractionRepo.findById(id)
            .orElseThrow(() -> new ApiException(404, "Attraction not found."));

    if (!packageAttractionRepo.findByAttractionId(id).isEmpty()) {
      throw new ApiException(
              409,
              "Cannot delete this attraction because it is used in travel packages. Deactivate it instead."
      );
    }

    attractionRepo.delete(attraction);
    return Map.of("deleted", true);
  }

  private void applyAttractionForm(
          Attraction attraction,
          AttractionForm form) {

    Destination destination = destinationRepo.findById(form.destinationId())
            .orElseThrow(() -> new ApiException(404, "Destination not found."));

    attraction.setDestination(destination);
    attraction.setName(form.name().trim());
    attraction.setDescription(form.description());
    attraction.setImg(form.img());
    attraction.setCategory(form.category());
    attraction.setFeatured(Boolean.TRUE.equals(form.featured()));
    attraction.setActive(form.active() == null || form.active());
    attraction.setLatitude(form.latitude());
    attraction.setLongitude(form.longitude());
    attraction.setEntryFee(form.entryFee());
    attraction.setCurrency(
            form.currency() == null || form.currency().isBlank()
                    ? "CNY"
                    : form.currency().trim().toUpperCase(Locale.ROOT)
    );
    attraction.setRating(form.rating());
    attraction.setVisitingDuration(form.visitingDuration());
    attraction.setAddress(form.address());
    attraction.setOpeningHours(form.openingHours());
    attraction.setTicketInfo(form.ticketInfo());
  }

  private AttractionDto toAttractionDto(Attraction a) {
    return new AttractionDto(
            a.getId(),
            a.getDestination().getId(),
            a.getName(),
            a.getDescription(),
            a.getImg(),
            a.getCategory(),
            a.getFeatured(),
            a.getActive(),
            a.getLatitude(),
            a.getLongitude(),
            a.getEntryFee(),
            a.getCurrency(),
            a.getRating(),
            a.getVisitingDuration(),
            a.getAddress(),
            a.getOpeningHours(),
            a.getTicketInfo()
    );
  }
  // ---------------- PAYMENT HISTORY ----------------

  @GetMapping("/payments")
  public List<PaymentDto> successfulPayments() {
    return paymentRepo.findByStatusIgnoreCaseOrderByPaidAtAsc("SUCCESS")
            .stream()
            .map(payment -> new PaymentDto(
                    payment.getId(),
                    payment.getBooking().getId(),
                    payment.getTransactionRef(),
                    payment.getPaymentMethod(),
                    payment.getAmount(),
                    payment.getCurrency(),
                    payment.getStatus(),
                    payment.getCreatedAt(),
                    payment.getPaidAt()
            ))
            .toList();
  }
  // ---------------- STATS ----------------

  @GetMapping("/stats")
  public Stats stats() {
    BigDecimal revenue = paymentRepo.sumSuccessfulPayments();

    return new Stats(
            packageRepo.count(),
            bookingRepo.count(),
            userRepo.count(),
            revenue
    );
  }

  public record RoleRequest(String role) {}
}
