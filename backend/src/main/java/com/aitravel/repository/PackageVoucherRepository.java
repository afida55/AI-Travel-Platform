
package com.aitravel.repository;

import com.aitravel.entity.PackageVoucher;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PackageVoucherRepository
        extends JpaRepository<PackageVoucher, Long> {

    Optional<PackageVoucher> findByVoucherCode(String voucherCode);

    Optional<PackageVoucher> findByBookingItemId(Long bookingItemId);

    List<PackageVoucher> findByBookingItemBookingUserId(Long userId);
    List<PackageVoucher> findByBookingItemBookingId(Long bookingId);
}
