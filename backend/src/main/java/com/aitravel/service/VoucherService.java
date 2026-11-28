
package com.aitravel.service;

import com.aitravel.dto.Dtos.VoucherDto;
import com.aitravel.entity.PackageVoucher;
import com.aitravel.entity.User;
import com.aitravel.exception.ApiException;
import com.aitravel.repository.PackageVoucherRepository;
import com.aitravel.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class VoucherService {

    private final PackageVoucherRepository vouchers;
    private final UserRepository users;

    public VoucherService(
            PackageVoucherRepository vouchers,
            UserRepository users
    ) {
        this.vouchers = vouchers;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<VoucherDto> myVouchers(String username) {

        User user = users.findByName(username)
                .orElseThrow(() ->
                        new ApiException(401, "Unknown user"));

        return vouchers.findByBookingItemBookingUserId(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<VoucherDto> allVouchers() {

        return vouchers.findAll()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public VoucherDto verify(String code, String adminUsername) {

        PackageVoucher voucher = vouchers.findByVoucherCode(
                code.trim().toUpperCase()
        ).orElseThrow(() ->
                new ApiException(404, "Voucher not found"));

        if (!"ACTIVE".equals(voucher.getStatus())) {
            throw new ApiException(400,
                    "Voucher is not active");
        }

        if ("Cancelled".equalsIgnoreCase(
                voucher.getBookingItem().getBooking().getStatus())) {
            throw new ApiException(400,
                    "This booking has been cancelled");
        }

        User admin = users.findByName(adminUsername)
                .orElseThrow(() ->
                        new ApiException(401, "Admin not found"));

        voucher.setStatus("USED");
        voucher.setUsedAt(LocalDateTime.now());
        voucher.setVerifiedBy(admin);

        return toDto(vouchers.save(voucher));
    }

    private VoucherDto toDto(PackageVoucher voucher) {

        return new VoucherDto(
                voucher.getId(),
                voucher.getBookingItem().getBooking().getId(),
                voucher.getBookingItem().getId(),
                voucher.getBookingItem().getTitle(),
                voucher.getBookingItem().getTravelDate(),
                voucher.getVoucherCode(),
                voucher.getStatus(),
                voucher.getIssuedAt() == null
                        ? null
                        : voucher.getIssuedAt().toString(),
                voucher.getUsedAt() == null
                        ? null
                        : voucher.getUsedAt().toString(),
                voucher.getVerifiedBy() == null
                        ? null
                        : voucher.getVerifiedBy().getName()
        );
    }
}
