
package com.aitravel.service;

import static com.aitravel.dto.Dtos.*;

import com.aitravel.entity.User;
import com.aitravel.exception.ApiException;
import com.aitravel.repository.UserRepository;
import com.aitravel.security.JwtService;
import com.google.firebase.auth.FirebaseToken;

import java.text.Normalizer;
import java.util.Locale;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

  private final UserRepository users;
  private final PasswordEncoder encoder;
  private final JwtService jwt;
  private final FirebaseTokenService firebaseTokenService;

  public AuthService(
          UserRepository users,
          PasswordEncoder encoder,
          JwtService jwt,
          FirebaseTokenService firebaseTokenService
  ) {
    this.users = users;
    this.encoder = encoder;
    this.jwt = jwt;
    this.firebaseTokenService = firebaseTokenService;
  }

  // ==========================================
  // REGISTER WITH EMAIL AND PASSWORD
  // ==========================================

  @Transactional
  public AuthResponse register(Credentials c) {

    String name = c.name() == null ? "" : c.name().trim();

    if (name.isBlank()) {
      throw new ApiException(400, "Username is required.");
    }

    if (name.length() > 50) {
      throw new ApiException(
              400,
              "Username must be 50 characters or fewer."
      );
    }

    String email = c.email() == null
            ? ""
            : c.email().trim().toLowerCase(Locale.ROOT);

    if (email.isBlank()) {
      throw new ApiException(400, "Email address is required.");
    }

    if (users.existsByNameIgnoreCase(name)) {
      throw new ApiException(409, "Username already exists.");
    }

    // Maximum two accounts for one email.
    long accountCount = users.countByEmailIgnoreCase(email);

    if (accountCount >= 2) {
      throw new ApiException(
              409,
              "This email already has the maximum of two accounts."
      );
    }

    User u = new User();

    u.setName(name);
    u.setEmail(email);
    u.setPasswordHash(encoder.encode(c.pw()));
    u.setAuthProvider("LOCAL");
    u.setProviderId(null);
    u.setRole("USER");

    u = users.save(u);

    return new AuthResponse(
            jwt.generate(u.getName(), u.getRole()),
            u.getName(),
            u.getEmail(),
            u.getRole()
    );
  }

  // ==========================================
  // LOGIN WITH EMAIL/USERNAME AND PASSWORD
  // ==========================================

  public AuthResponse login(Credentials c) {

    String name = c.name() == null ? "" : c.name().trim();

    User u = users.findByNameOrEmail(
                    name,
                    name.toLowerCase(Locale.ROOT)
            )
            .orElseThrow(() ->
                    new ApiException(
                            401,
                            "Invalid username or password."
                    )
            );

    if (u.getPasswordHash() == null) {
      throw new ApiException(
              401,
              "This account uses "
                      + u.getAuthProvider().toLowerCase(Locale.ROOT)
                      + " login. Please continue with social login."
      );
    }

    if (c.pw() == null ||
            !encoder.matches(c.pw(), u.getPasswordHash())) {
      throw new ApiException(
              401,
              "Invalid username or password."
      );
    }

    return new AuthResponse(
            jwt.generate(u.getName(), u.getRole()),
            u.getName(),
            u.getEmail(),
            u.getRole()
    );
  }

  // ==========================================
  // LOGIN WITH GOOGLE
  // ==========================================

  @Transactional
  public AuthResponse googleLogin(String idToken) {

    FirebaseToken firebaseToken =
            firebaseTokenService.verify(idToken);

    String uid = firebaseToken.getUid();

    String email = firebaseToken.getEmail() == null
            ? ""
            : firebaseToken.getEmail()
            .trim()
            .toLowerCase(Locale.ROOT);

    if (email.isBlank()) {
      throw new ApiException(
              401,
              "Google account does not have an email address."
      );
    }

    // Only verified Google accounts are accepted.
    Object emailVerified =
            firebaseToken.getClaims().get("email_verified");

    if (!Boolean.TRUE.equals(emailVerified)) {
      throw new ApiException(
              401,
              "Please verify your Google email before signing in."
      );
    }

    // STEP 1: Find an existing Google account using Firebase UID.
    // This is what makes future Google logins go directly to the
    // same account instead of creating another one.

    User user = users.findByAuthProviderAndProviderId(
                    "GOOGLE",
                    uid
            )
            .orElse(null);

    if (user != null) {

      return new AuthResponse(
              jwt.generate(user.getName(), user.getRole()),
              user.getName(),
              user.getEmail(),
              user.getRole()
      );
    }

    // STEP 2: No Google account exists for this UID.
    // Check how many accounts already use this email.

    long accountCount = users.countByEmailIgnoreCase(email);

    if (accountCount >= 2) {
      throw new ApiException(
              409,
              "This email already has the maximum of two accounts."
      );
    }

    // STEP 3: Create a separate Google account.
    // Do NOT link or overwrite the existing local account.

    user = new User();

    user.setName(
            createUniqueGoogleUsername(firebaseToken.getName())
    );

    user.setEmail(email);
    user.setPasswordHash(null);
    user.setAuthProvider("GOOGLE");
    user.setProviderId(uid);
    user.setRole("USER");

    user.setProfilePhoto(
            (String) firebaseToken.getClaims().get("picture")
    );

    user = users.save(user);

    // STEP 4: Return the new account's Wanderly JWT.

    return new AuthResponse(
            jwt.generate(user.getName(), user.getRole()),
            user.getName(),
            user.getEmail(),
            user.getRole()
    );
  }

  // ==========================================
  // GENERATE A UNIQUE GOOGLE USERNAME
  // ==========================================

  private String createUniqueGoogleUsername(String displayName) {

    if (displayName == null || displayName.isBlank()) {
      displayName = "googleuser";
    }

    String normalized = Normalizer.normalize(
            displayName,
            Normalizer.Form.NFD
    ).replaceAll("\\p{M}", "");

    String base = normalized
            .replaceAll("[^a-zA-Z0-9]", "")
            .toLowerCase(Locale.ROOT);

    if (base.isBlank()) {
      base = "googleuser";
    }

    base = base.substring(
            0,
            Math.min(base.length(), 40)
    );

    String candidate = base;
    int suffix = 1;

    while (users.existsByNameIgnoreCase(candidate)) {

      String ending = String.valueOf(suffix++);

      candidate = base.substring(
              0,
              Math.min(base.length(), 50 - ending.length())
      ) + ending;
    }

    return candidate;
  }
}
