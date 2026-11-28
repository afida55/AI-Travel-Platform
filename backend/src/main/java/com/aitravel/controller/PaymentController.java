
package com.aitravel.controller;

import com.aitravel.dto.Dtos.PaymentDto;
import com.aitravel.dto.Dtos.PaymentRequest;
import com.aitravel.service.PaymentService;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService payments;

    public PaymentController(PaymentService payments) {
        this.payments = payments;
    }

    @PostMapping("/{bookingId}")
    public PaymentDto process(
            Authentication authentication,
            @PathVariable Long bookingId,
            @Valid @RequestBody PaymentRequest request
    ) {
        return payments.process(
                authentication.getName(),
                bookingId,
                request
        );
    }
}
