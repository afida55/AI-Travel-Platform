
package com.aitravel.repository;

import com.aitravel.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);

    long countByUserIdAndReadFalse(Long userId);

    Optional<Notification> findByIdAndUserId(Long id, Long userId);

    @Query("""
            SELECT CASE WHEN COUNT(n) > 0 THEN true ELSE false END
            FROM Notification n
            WHERE n.bookingItem.id = :bookingItemId
              AND n.reminderDaysBefore = :daysBefore
            """)
    boolean existsTravelReminder(
            @Param("bookingItemId") Long bookingItemId,
            @Param("daysBefore") Integer daysBefore
    );
}
