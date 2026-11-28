
package com.aitravel;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.aitravel.dto.Dtos.Contact;
import com.aitravel.dto.Dtos.OrderItemDto;
import com.aitravel.dto.Dtos.OrderRequest;
import com.aitravel.entity.Booking;
import com.aitravel.entity.TravelPackage;
import com.aitravel.entity.User;
import com.aitravel.exception.ApiException;
import com.aitravel.repository.BookingRepository;
import com.aitravel.repository.UserRepository;
import com.aitravel.service.BookingService;
import com.aitravel.service.NotificationService;
import com.aitravel.service.PackageService;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookings;

    @Mock
    private UserRepository users;

    @Mock
    private PackageService packages;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private BookingService service;

    @Test
    void createSavesDatabasePricesAndReturnsThePersistedBookingForHistory() {

        User user = new User();
        user.setName("traveler");

        TravelPackage travelPackage = new TravelPackage();
        travelPackage.setId(7L);
        travelPackage.setTitle("Chengdu food trail");
        travelPackage.setPrice(320);

        when(users.findByName("traveler"))
                .thenReturn(Optional.of(user));

        when(packages.find(7L))
                .thenReturn(travelPackage);

        AtomicReference<Booking> persisted = new AtomicReference<>();

        when(bookings.save(any(Booking.class))).thenAnswer(invocation -> {
            Booking booking = invocation.getArgument(0);
            booking.setId(42L);
            persisted.set(booking);
            return booking;
        });

        OrderRequest request = new OrderRequest(
                List.of(new OrderItemDto(
                        7L,
                        "PACKAGE",
                        "Untrusted client title",
                        LocalDate.now().plusDays(2).toString(),
                        2,
                        null,
                        null
                )),
                new Contact("Traveler", "555-0100")
        );

        var saved = service.create("traveler", request);

        when(bookings.findByUserNameOrderByIdDesc("traveler"))
                .thenReturn(List.of(persisted.get()));

        assertEquals(42L, saved.id());
        assertEquals(
                new java.math.BigDecimal("640"),
                saved.total()
        );
        assertEquals(
                "Chengdu food trail",
                saved.items().get(0).title()
        );
        assertEquals(
                new java.math.BigDecimal("320"),
                saved.items().get(0).price()
        );
        assertEquals("Pending", saved.status());
        assertEquals(42L, service.mine("traveler").get(0).id());

        verify(bookings).save(any(Booking.class));

        verify(notificationService).create(
                any(User.class),
                any(String.class),
                any(String.class),
                any(String.class)
        );
    }

    @Test
    void createRejectsPastTravelDatesWithoutSaving() {

        User user = new User();
        user.setName("traveler");

        when(users.findByName("traveler"))
                .thenReturn(Optional.of(user));

        OrderRequest request = new OrderRequest(
                List.of(new OrderItemDto(
                        7L,
                        "PACKAGE",
                        "Trip",
                        LocalDate.now().minusDays(1).toString(),
                        1,
                        null,
                        null
                )),
                new Contact("Traveler", "555-0100")
        );

        ApiException error = assertThrows(
                ApiException.class,
                () -> service.create("traveler", request)
        );

        assertEquals(
                "Travel date must be today or later",
                error.getMessage()
        );

        verify(bookings, never()).save(any(Booking.class));
    }
}
