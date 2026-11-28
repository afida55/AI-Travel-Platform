
package com.aitravel.service;

import com.aitravel.dto.Dtos.ProfileDto;
import com.aitravel.dto.Dtos.ProfileUpdateRequest;
import com.aitravel.entity.User;
import com.aitravel.exception.ApiException;
import com.aitravel.repository.UserRepository;
import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;

@Service
public class ProfileService {

    private static final long MAX_PHOTO_SIZE = 5 * 1024 * 1024;

    private final UserRepository users;
    private final Cloudinary cloudinary;

    public ProfileService(
            UserRepository users,
            Cloudinary cloudinary
    ) {
        this.users = users;
        this.cloudinary = cloudinary;
    }

    @Transactional(readOnly = true)
    public ProfileDto getProfile(String username) {
        User user = getUser(username);
        return toDto(user);
    }

    @Transactional
    public ProfileDto updateProfile(
            String username,
            ProfileUpdateRequest request
    ) {
        User user = getUser(username);

        if (request.email() != null) {
            String email = request.email().trim().toLowerCase(Locale.ROOT);

            if (email.isBlank()) {
                throw new ApiException(400, "Email address is required.");
            }

            users.findByEmail(email).ifPresent(existing -> {
                if (!existing.getId().equals(user.getId())) {
                    throw new ApiException(409, "Email address is already in use.");
                }
            });

            user.setEmail(email);
        }

        if (request.firstName() != null) {
            user.setFirstName(request.firstName().trim());
        }

        if (request.lastName() != null) {
            user.setLastName(request.lastName().trim());
        }

        if (request.phone() != null) {
            user.setPhone(request.phone().trim());
        }

        if (request.dateOfBirth() != null) {
            user.setDateOfBirth(request.dateOfBirth());
        }

        if (request.profilePhoto() != null) {
            user.setProfilePhoto(request.profilePhoto().trim());
        }

        return toDto(users.save(user));
    }

    @Transactional
    public ProfileDto uploadProfilePhoto(
            String username,
            MultipartFile file
    ) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(400, "Please select an image.");
        }

        if (file.getContentType() == null ||
                !file.getContentType().startsWith("image/")) {
            throw new ApiException(400, "Only image files are allowed.");
        }

        if (file.getSize() > MAX_PHOTO_SIZE) {
            throw new ApiException(400, "Image must be 5 MB or smaller.");
        }

        try {
            Map<?, ?> result = cloudinary.uploader().upload(
                    file.getBytes(),
                    ObjectUtils.asMap(
                            "folder", "wanderly/profile-photos",
                            "resource_type", "image"
                    )
            );

            String photoUrl = (String) result.get("secure_url");

            if (photoUrl == null || photoUrl.isBlank()) {
                throw new ApiException(500, "Image upload failed.");
            }

            User user = getUser(username);
            user.setProfilePhoto(photoUrl);

            return toDto(users.save(user));

        } catch (IOException exception) {
            throw new ApiException(500, "Unable to upload profile image.");
        }
    }

    private User getUser(String username) {
        return users.findByName(username)
                .orElseThrow(() ->
                        new ApiException(404, "User profile not found.")
                );
    }

    private ProfileDto toDto(User user) {
        return new ProfileDto(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone(),
                user.getDateOfBirth(),
                user.getProfilePhoto(),
                user.getCreatedAt()
        );
    }
}
