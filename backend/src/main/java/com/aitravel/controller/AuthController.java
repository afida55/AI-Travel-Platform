package com.aitravel.controller;

import static com.aitravel.dto.Dtos.*;

import com.aitravel.service.AuthService;
import com.aitravel.service.PasswordResetService;
import com.aitravel.service.ProfileService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;
@RestController
@RequestMapping("/api/auth")
public class AuthController {

  private final AuthService auth;
  private final PasswordResetService passwordResetService;
  private final ProfileService profileService;

  public AuthController(
          AuthService auth,
          PasswordResetService passwordResetService,
          ProfileService profileService
  ) {
    this.auth = auth;
    this.passwordResetService = passwordResetService;
    this.profileService = profileService;
  }

  @PostMapping("/register")
  public AuthResponse register(@Valid @RequestBody Credentials c) {
    return auth.register(c);
  }

  @PostMapping("/login")
  public AuthResponse login(@Valid @RequestBody Credentials c) {
    return auth.login(c);
  }
  @PostMapping("/google")
  public AuthResponse googleLogin(
          @Valid @RequestBody GoogleAuthRequest request
  ) {
    return auth.googleLogin(request.idToken());
  }
  @PostMapping("/forgot-password")
  public MessageResponse forgotPassword(
          @Valid @RequestBody ForgotPasswordRequest request
  ) {
    return passwordResetService.requestPasswordReset(request);
  }

  @PostMapping("/reset-password")
  public MessageResponse resetPassword(
          @Valid @RequestBody ResetPasswordRequest request
  ) {
    return passwordResetService.resetPassword(request);
  }

  @GetMapping("/profile")
  public ProfileDto getProfile(Authentication authentication) {
    return profileService.getProfile(authentication.getName());
  }

  @PutMapping("/profile")
  public ProfileDto updateProfile(
          Authentication authentication,
          @Valid @RequestBody ProfileUpdateRequest request
  ) {
    return profileService.updateProfile(
            authentication.getName(),
            request
    );
  }

  @PostMapping(
          value = "/profile/photo",
          consumes = MediaType.MULTIPART_FORM_DATA_VALUE
  )
  public ProfileDto uploadProfilePhoto(
          Authentication authentication,
          @RequestParam("file") MultipartFile file
  ) {
    return profileService.uploadProfilePhoto(
            authentication.getName(),
            file
    );
  }
}