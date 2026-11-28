package com.aitravel;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.aitravel.dto.Dtos.AuthResponse;
import com.aitravel.dto.Dtos.Credentials;
import com.aitravel.entity.User;
import com.aitravel.repository.UserRepository;
import com.aitravel.security.JwtService;
import com.aitravel.service.AuthService;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

  @Mock private UserRepository users;
  @Mock private PasswordEncoder encoder;
  @Mock private JwtService jwt;
  @InjectMocks private AuthService auth;

  @Test
  void loginAcceptsEmailCaseInsensitively() {
    User user = new User();
    user.setName("amy");
    user.setEmail("amy@example.com");
    user.setPasswordHash("encoded-password");
    user.setRole("USER");

    when(users.findByNameOrEmail("AMY@EXAMPLE.COM", "amy@example.com"))
            .thenReturn(Optional.of(user));
    when(encoder.matches("correct-password", "encoded-password"))
            .thenReturn(true);
    when(jwt.generate("amy", "USER")).thenReturn("jwt-token");

    AuthResponse response = auth.login(
            new Credentials(" AMY@EXAMPLE.COM ", null, "correct-password")
    );

    assertEquals("jwt-token", response.token());
    assertEquals("amy", response.name());
    assertEquals("amy@example.com", response.email());
    verify(users).findByNameOrEmail("AMY@EXAMPLE.COM", "amy@example.com");
  }
}
