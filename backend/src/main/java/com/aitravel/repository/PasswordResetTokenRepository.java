
package com.aitravel.repository;

import com.aitravel.entity.PasswordResetToken;
import com.aitravel.entity.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PasswordResetTokenRepository
        extends JpaRepository<PasswordResetToken, Long> {

    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    void deleteByUser(User user);

    void deleteByExpiresAtBefore(java.time.LocalDateTime dateTime);
}
