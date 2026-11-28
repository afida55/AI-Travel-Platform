
package com.aitravel.controller;

import com.aitravel.dto.Dtos.VoucherDto;
import com.aitravel.service.VoucherService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class VoucherController {

    private final VoucherService voucherService;

    public VoucherController(VoucherService voucherService) {
        this.voucherService = voucherService;
    }

    // Customer: view their own vouchers
    @GetMapping("/vouchers")
    public List<VoucherDto> myVouchers(Authentication authentication) {
        return voucherService.myVouchers(authentication.getName());
    }

    // Admin: view all vouchers
    @GetMapping("/admin/vouchers")
    public List<VoucherDto> allVouchers() {
        return voucherService.allVouchers();
    }

    // Admin: verify and redeem a voucher
    @PostMapping("/admin/vouchers/verify")
    public VoucherDto verify(
            Authentication authentication,
            @RequestBody Map<String, String> request
    ) {
        String code = request.get("code");

        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Voucher code is required");
        }

        return voucherService.verify(
                code,
                authentication.getName()
        );
    }
}
