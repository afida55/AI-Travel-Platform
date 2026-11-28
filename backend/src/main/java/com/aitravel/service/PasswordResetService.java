
package com.aitravel.service;

import static com.aitravel.dto.Dtos.*;

import com.aitravel.entity.PasswordResetToken;
import com.aitravel.entity.User;
import com.aitravel.repository.PasswordResetTokenRepository;
import com.aitravel.repository.UserRepository;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PasswordResetService {

    private final UserRepository users;
    private final PasswordResetTokenRepository tokens;
    private final PasswordEncoder encoder;
    private final JavaMailSender mailSender;

    @Value("${app.password-reset.expiry-minutes:15}")
    private long expiryMinutes;

    @Value("${app.frontend.url}")
    private String frontendUrl;

    private static final SecureRandom RANDOM = new SecureRandom();

    public PasswordResetService(
            UserRepository users,
            PasswordResetTokenRepository tokens,
            PasswordEncoder encoder,
            JavaMailSender mailSender
    ) {
        this.users = users;
        this.tokens = tokens;
        this.encoder = encoder;
        this.mailSender = mailSender;
    }

    @Transactional
    public MessageResponse requestPasswordReset(ForgotPasswordRequest request) {

        String email = request.email().trim().toLowerCase(Locale.ROOT);

        User user = users.findByEmail(email).orElse(null);

        // Always return the same message to avoid revealing registered emails.
        if (user == null
                || user.getPasswordHash() == null
                || !"LOCAL".equalsIgnoreCase(user.getAuthProvider())) {
            return new MessageResponse(
                    "If an eligible account exists, a password reset link will be sent."
            );
        }

        // Remove any previously issued reset tokens.
        tokens.deleteByUser(user);

        // Generate a secure random token.
        byte[] randomBytes = new byte[32];
        RANDOM.nextBytes(randomBytes);

        String rawToken = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        // Store only the SHA-256 hash.
        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setTokenHash(hashToken(rawToken));
        resetToken.setUser(user);
        resetToken.setCreatedAt(LocalDateTime.now());
        resetToken.setExpiresAt(
                LocalDateTime.now().plusMinutes(expiryMinutes)
        );
        resetToken.setUsed(false);

        tokens.saveAndFlush(resetToken);

        // HashRouter is used by the Wanderly frontend.
        String resetLink = frontendUrl
                + "/#/reset-password?token="
                + rawToken;

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(user.getEmail());
        message.setSubject("Reset Your Wanderly Password");
        message.setText(
                "Hello " + user.getName() + ",\n\n"
                        + "We received a request to reset your Wanderly password.\n\n"
                        + "Click the link below to choose a new password:\n"
                        + resetLink + "\n\n"
                        + "This link expires in " + expiryMinutes + " minutes "
                        + "and can only be used once.\n\n"
                        + "If you did not request this, you can safely ignore this email.\n\n"
                        + "Best regards,\n"
                        + "Wanderly Team"
        );

        mailSender.send(message);

        return new MessageResponse(
                "If an eligible account exists, a password reset link will be sent."
        );
    }

    @Transactional
    public MessageResponse resetPassword(ResetPasswordRequest request) {

        String tokenHash = hashToken(request.token());

        PasswordResetToken resetToken = tokens.findByTokenHash(tokenHash)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Invalid or expired password reset link."
                        )
                );

        if (resetToken.isUsed()
                || resetToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Invalid or expired password reset link."
            );
        }

        User user = resetToken.getUser();

        user.setPasswordHash(encoder.encode(request.newPassword()));
        users.save(user);

        resetToken.setUsed(true);
        tokens.save(resetToken);

        return new MessageResponse(
                "Your password has been reset successfully. You can now sign in."
        );
    }

    private String hashToken(String token) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hashedBytes = digest.digest(
                    token.getBytes(StandardCharsets.UTF_8)
            );

            return Base64.getEncoder().encodeToString(hashedBytes);

        } catch (Exception exception) {
            throw new IllegalStateException(
                    "Unable to process password reset token.",
                    exception
            );
        }
    }
}
