package com.aitravel.repository;

import com.aitravel.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByBookingIdOrderByIdDesc(Long bookingId);

    Optional<Payment> findByTransactionRef(String transactionRef);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE UPPER(p.status) = 'SUCCESS'")
    BigDecimal sumSuccessfulPayments();

    List<Payment> findByStatusIgnoreCaseOrderByPaidAtAsc(String status);
}