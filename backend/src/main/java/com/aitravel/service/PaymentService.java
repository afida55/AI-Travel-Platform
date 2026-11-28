package com.aitravel.service;

import com.aitravel.dto.Dtos.PaymentDto;
import com.aitravel.dto.Dtos.PaymentRequest;
import com.aitravel.entity.Booking;
import com.aitravel.entity.Payment;
import com.aitravel.entity.User;
import com.aitravel.exception.ApiException;
import com.aitravel.repository.BookingRepository;
import com.aitravel.repository.PaymentRepository;
import com.aitravel.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class PaymentService {

    private final PaymentRepository payments;
    private final BookingRepository bookings;
    private final UserRepository users;
    private final BookingService bookingService;

    public PaymentService(
            PaymentRepository payments,
            BookingRepository bookings,
            UserRepository users,
            BookingService bookingService
    ) {
        this.payments = payments;
        this.bookings = bookings;
        this.users = users;
        this.bookingService = bookingService;
    }

    @Transactional
    public PaymentDto process(
            String username,
            Long bookingId,
            PaymentRequest request
    ) {
        User user = users.findByName(username)
                .orElseThrow(() ->
                        new ApiException(401, "Unknown user"));

        Booking booking = bookings.findById(bookingId)
                .orElseThrow(() ->
                        new ApiException(404, "Booking not found"));

        if (!booking.getUser().getId().equals(user.getId())) {
            throw new ApiException(403, "This is not your booking");
        }

        if ("Paid".equals(booking.getStatus())) {
            throw new ApiException(
                    400,
                    "This booking has already been paid successfully. If you want to travel on another date, please create a new booking."
            );
        }

        if (!"Pending".equals(booking.getStatus())) {
            throw new ApiException(
                    400,
                    "This booking is not eligible for payment because its current status is "
                            + booking.getStatus() + "."
            );
        }

        Payment payment = new Payment();
        payment.setBooking(booking);
        payment.setTransactionRef(
                "WND-PAY-" +
                        UUID.randomUUID().toString()
                                .replace("-", "")
                                .substring(0, 16)
                                .toUpperCase()
        );

        payment.setPaymentMethod(request.paymentMethod());
        payment.setAmount(booking.getTotal());
        payment.setCurrency("CNY");

        if (request.simulateFailure()) {
            payment.setStatus("FAILED");
        } else {
            payment.setStatus("SUCCESS");
            payment.setPaidAt(LocalDateTime.now());

            bookingService.completePayment(bookingId);
        }

        Payment saved = payments.save(payment);

        return new PaymentDto(
                saved.getId(),
                bookingId,
                saved.getTransactionRef(),
                saved.getPaymentMethod(),
                saved.getAmount(),
                saved.getCurrency(),
                saved.getStatus(),
                saved.getCreatedAt(),
                saved.getPaidAt()
        );
    }
}
