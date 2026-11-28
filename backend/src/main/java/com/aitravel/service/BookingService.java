
package com.aitravel.service;

import static com.aitravel.dto.Dtos.*;

import com.aitravel.entity.*;
import com.aitravel.exception.ApiException;
import com.aitravel.repository.*;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {

  private static final Set<String> STATUSES =
          Set.of("Pending", "Paid", "Confirmed", "Completed", "Cancelled");

  private static final String CODE_CHARACTERS =
          "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

  private static final SecureRandom RANDOM = new SecureRandom();

  private final BookingRepository bookings;
  private final UserRepository users;
  private final PackageService packages;
  private final AttractionRepository attractions;
  private final PackageVoucherRepository vouchers;
  private final NotificationService notificationService;

  public BookingService(
          BookingRepository bookings,
          UserRepository users,
          PackageService packages,
          AttractionRepository attractions,
          PackageVoucherRepository vouchers,
          NotificationService notificationService
  ) {
    this.bookings = bookings;
    this.users = users;
    this.packages = packages;
    this.attractions = attractions;
    this.vouchers = vouchers;
    this.notificationService = notificationService;
  }

  // Create a pending booking and notify the user.
  @Transactional
  public OrderDto create(String username, OrderRequest r) {

    User u = users.findByName(username)
            .orElseThrow(() -> new ApiException(401, "Unknown user"));

    Booking b = new Booking();
    b.setUser(u);
    b.setStatus("Pending");

    if (r.contact() != null) {
      b.setContactName(r.contact().n());
      b.setContactPhone(r.contact().p());
    }

    BigDecimal total = BigDecimal.ZERO;

    for (OrderItemDto i : r.items()) {

      if (i.qty() < 1 || i.qty() > 10) {
        throw new ApiException(
                400,
                "Quantity must be between 1 and 10"
        );
      }

      try {
        if (LocalDate.parse(i.date()).isBefore(LocalDate.now())) {
          throw new ApiException(
                  400,
                  "Travel date must be today or later"
          );
        }
      } catch (DateTimeParseException exception) {
        throw new ApiException(
                400,
                "Travel date must use YYYY-MM-DD format"
        );
      }

      String type = i.type() == null
              ? "PACKAGE"
              : i.type().trim().toUpperCase(Locale.ROOT);

      BookingItem item = new BookingItem();
      item.setBooking(b);
      item.setItemType(type);
      item.setTravelDate(i.date());
      item.setQty(i.qty());

      BigDecimal price;

      if ("PACKAGE".equals(type)) {

        TravelPackage p = packages.find(i.id());

        price = BigDecimal.valueOf(p.getPrice());

        item.setPackageId(p.getId());
        item.setAttractionId(null);
        item.setTitle(p.getTitle());

      } else if ("ATTRACTION".equals(type)) {

        Attraction attraction = attractions.findById(i.id())
                .orElseThrow(() ->
                        new ApiException(404, "Attraction not found"));

        price = attraction.getEntryFee();

        if (price == null ||
                price.compareTo(BigDecimal.ZERO) < 0) {
          throw new ApiException(
                  400,
                  "Invalid attraction entry fee"
          );
        }

        item.setPackageId(null);
        item.setAttractionId(attraction.getId());
        item.setTitle(attraction.getName());

      } else {
        throw new ApiException(
                400,
                "Invalid booking item type"
        );
      }

      item.setPrice(price);
      b.getItems().add(item);

      total = total.add(
              price.multiply(BigDecimal.valueOf(i.qty()))
      );
    }

    b.setTotal(total);

    Booking savedBooking = bookings.save(b);

    // Notify the user after the booking has been saved.
    notificationService.create(
            u,
            "Booking request submitted",
            "Your booking #" + savedBooking.getId()
                    + " has been submitted and is awaiting payment.",
            "BOOKING_CREATED"
    );

    return toDto(savedBooking);
  }

  // Edit an existing pending booking.
  // Only existing items can be edited or removed.
  @Transactional
  public OrderDto update(
          String username,
          Long id,
          UpdateOrderRequest request
  ) {

    Booking booking = find(id);

    // Verify ownership.
    if (!booking.getUser().getName().equals(username)) {
      throw new ApiException(403, "This is not your booking");
    }

    // Only pending bookings can be edited.
    if (!"Pending".equalsIgnoreCase(booking.getStatus())) {
      throw new ApiException(
              400,
              "Only pending bookings can be edited."
      );
    }

    if (request.items() == null || request.items().isEmpty()) {
      throw new ApiException(
              400,
              "A booking must contain at least one item."
      );
    }

    // Index existing booking items by their database IDs.
    Map<Long, BookingItem> existingItems = new HashMap<>();

    for (BookingItem item : booking.getItems()) {
      existingItems.put(item.getId(), item);
    }

    Set<Long> usedItemIds = new HashSet<>();
    BigDecimal newTotal = BigDecimal.ZERO;

    for (OrderItemDto dto : request.items()) {

      if (dto.qty() < 1 || dto.qty() > 10) {
        throw new ApiException(
                400,
                "Quantity must be between 1 and 10."
        );
      }

      LocalDate travelDate;

      try {
        travelDate = LocalDate.parse(dto.date());
      } catch (DateTimeParseException e) {
        throw new ApiException(
                400,
                "Travel date must use YYYY-MM-DD format."
        );
      }

      if (travelDate.isBefore(LocalDate.now())) {
        throw new ApiException(
                400,
                "Travel date must be today or later."
        );
      }

      // Require an existing booking item ID.
      if (dto.bookingItemId() == null) {
        throw new ApiException(
                400,
                "Only existing booking items can be edited."
        );
      }

      // Prevent duplicate booking item IDs.
      if (!usedItemIds.add(dto.bookingItemId())) {
        throw new ApiException(
                400,
                "A booking item cannot be included twice."
        );
      }

      // Find the item inside this booking.
      BookingItem item = existingItems.get(dto.bookingItemId());

      if (item == null) {
        throw new ApiException(
                400,
                "Invalid booking item for this booking."
        );
      }

      // Editing is limited to date and quantity.
      // Do not allow the client to replace the booked product.
      String originalType = item.getItemType();

      Long originalProductId;

      if ("PACKAGE".equalsIgnoreCase(originalType)) {
        originalProductId = item.getPackageId();
      } else if ("ATTRACTION".equalsIgnoreCase(originalType)) {
        originalProductId = item.getAttractionId();
      } else {
        throw new ApiException(
                400,
                "Invalid existing booking item type."
        );
      }

      String requestedType = dto.type() == null
              ? originalType
              : dto.type().trim().toUpperCase(Locale.ROOT);

      if (!originalType.equalsIgnoreCase(requestedType)
              || !Objects.equals(originalProductId, dto.id())) {
        throw new ApiException(
                400,
                "You cannot change the product in an existing booking item."
        );
      }

      // Recalculate price using the database.
      BigDecimal price;

      if ("PACKAGE".equalsIgnoreCase(originalType)) {

        TravelPackage travelPackage =
                packages.find(originalProductId);

        price = BigDecimal.valueOf(travelPackage.getPrice());

      } else {

        Attraction attraction = attractions.findById(originalProductId)
                .orElseThrow(() ->
                        new ApiException(404, "Attraction not found"));

        price = attraction.getEntryFee();

        if (price == null ||
                price.compareTo(BigDecimal.ZERO) < 0) {
          throw new ApiException(
                  400,
                  "Invalid attraction entry fee."
          );
        }
      }

      // Update only the permitted fields.
      item.setTravelDate(dto.date());
      item.setQty(dto.qty());
      item.setPrice(price);

      newTotal = newTotal.add(
              price.multiply(BigDecimal.valueOf(dto.qty()))
      );
    }

    // Remove items omitted from the updated request.
    // Booking uses orphanRemoval=true, so omitted items are deleted.
    booking.getItems().removeIf(
            item -> item.getId() != null
                    && !usedItemIds.contains(item.getId())
    );

    // Never trust the total supplied by the frontend.
    booking.setTotal(newTotal);

    Booking saved = bookings.save(booking);

    return toDto(saved);
  }

  // Complete booking after successful payment.
  // Generate one voucher for every booking item.
  @Transactional
  public Booking completePayment(Long bookingId) {

    Booking booking = find(bookingId);

    // Prevent duplicate payment notifications and vouchers.
    if ("Paid".equals(booking.getStatus())) {
      return booking;
    }

    if (!"Pending".equals(booking.getStatus())) {
      throw new ApiException(
              400,
              "Booking cannot be paid"
      );
    }

    booking.setStatus("Paid");

    for (BookingItem item : booking.getItems()) {

      if (vouchers.findByBookingItemId(item.getId()).isEmpty()) {

        PackageVoucher voucher = new PackageVoucher();
        voucher.setBookingItem(item);
        voucher.setVoucherCode(generateVoucherCode());
        voucher.setStatus("ACTIVE");

        vouchers.save(voucher);
      }
    }

    // Notify the booking owner after successful payment processing.
    notificationService.create(
            booking.getUser(),
            "Payment successful",
            "Payment for booking #" + booking.getId()
                    + " was successful. Your vouchers are being prepared.",
            "PAYMENT_SUCCESSFUL"
    );

    return booking;
  }

  private String generateVoucherCode() {

    StringBuilder code = new StringBuilder("WND-");

    for (int i = 0; i < 12; i++) {
      int index = RANDOM.nextInt(CODE_CHARACTERS.length());
      code.append(CODE_CHARACTERS.charAt(index));
    }

    return code.toString();
  }

  @Transactional(readOnly = true)
  public List<OrderDto> mine(String username) {

    return bookings.findByUserNameOrderByIdDesc(username)
            .stream()
            .map(BookingService::toDto)
            .toList();
  }

  @Transactional(readOnly = true)
  public List<OrderDto> all() {

    return bookings.findAllByOrderByIdDesc()
            .stream()
            .map(BookingService::toDto)
            .toList();
  }

  // Cancel a booking and notify its owner.
  @Transactional
  public OrderDto cancel(String username, Long id) {

    Booking b = find(id);

    if (!b.getUser().getName().equals(username)) {
      throw new ApiException(403, "This is not your order");
    }

    if (!"Pending".equalsIgnoreCase(b.getStatus())
            && !"Paid".equalsIgnoreCase(b.getStatus())) {
      throw new ApiException(
              400,
              "Only pending or paid bookings can be cancelled."
      );
    }

    b.setStatus("Cancelled");
    updateVoucherStatus(b, "CANCELLED");

    notificationService.create(
            b.getUser(),
            "Booking cancelled",
            "Your booking #" + b.getId()
                    + " has been cancelled.",
            "BOOKING_CANCELLED"
    );

    return toDto(b);
  }

  // Update booking status and notify the owner only if it changed.
  @Transactional
  public OrderDto setStatus(Long id, String status) {

    if (!STATUSES.contains(status)) {
      throw new ApiException(400, "Invalid status");
    }

    Booking b = find(id);

    String previousStatus = b.getStatus();

    // Avoid duplicate notifications if the status is unchanged.
    if (Objects.equals(previousStatus, status)) {
      return toDto(b);
    }

    b.setStatus(status);

    if ("Cancelled".equals(status)) {
      updateVoucherStatus(b, "CANCELLED");
    }

    notificationService.create(
            b.getUser(),
            "Booking status updated",
            "Your booking #" + b.getId()
                    + " status changed from "
                    + previousStatus + " to " + status + ".",
            "BOOKING_STATUS_UPDATED"
    );

    return toDto(b);
  }

  private void updateVoucherStatus(Booking booking, String status) {

    List<PackageVoucher> bookingVouchers =
            vouchers.findByBookingItemBookingId(booking.getId());

    for (PackageVoucher voucher : bookingVouchers) {
      if ("ACTIVE".equals(voucher.getStatus())) {
        voucher.setStatus(status);
      }
    }

    vouchers.saveAll(bookingVouchers);
  }

  private Booking find(Long id) {

    return bookings.findById(id)
            .orElseThrow(() ->
                    new ApiException(404, "Order not found"));
  }

  static OrderDto toDto(Booking b) {

    List<OrderItemDto> items = b.getItems()
            .stream()
            .map(i -> new OrderItemDto(
                    "ATTRACTION".equalsIgnoreCase(i.getItemType())
                            ? i.getAttractionId()
                            : i.getPackageId(),
                    i.getItemType() == null
                            ? "PACKAGE"
                            : i.getItemType(),
                    i.getTitle(),
                    i.getTravelDate(),
                    i.getQty(),
                    i.getPrice(),
                    i.getId()
            ))
            .toList();

    return new OrderDto(
            b.getId(),
            b.getCreatedAt().toLocalDate().toString(),
            items,
            b.getTotal(),
            b.getStatus(),
            b.getUser().getName()
    );
  }
}
