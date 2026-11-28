package com.aitravel.repository;

import com.aitravel.entity.BookingItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Collection;

public interface BookingItemRepository
        extends JpaRepository<BookingItem, Long> {

    List<BookingItem> findByBookingId(Long bookingId);

    List<BookingItem> findByBookingIdAndItemType(
            Long bookingId,
            String itemType
    );

    List<BookingItem> findByTravelDateAndBooking_StatusIn(
            String travelDate,
            Collection<String> statuses
    );
}