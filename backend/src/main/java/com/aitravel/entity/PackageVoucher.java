
package com.aitravel.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "package_vouchers")
@Getter
@Setter
@NoArgsConstructor
public class PackageVoucher {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "booking_item_id", nullable = false, unique = true)
    private BookingItem bookingItem;

    @Column(name = "voucher_code", nullable = false, unique = true, length = 40)
    private String voucherCode;

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE";

    @Column(name = "issued_at", nullable = false)
    private LocalDateTime issuedAt = LocalDateTime.now();

    @Column(name = "used_at")
    private LocalDateTime usedAt;

    @ManyToOne
    @JoinColumn(name = "verified_by")
    private User verifiedBy;
}
