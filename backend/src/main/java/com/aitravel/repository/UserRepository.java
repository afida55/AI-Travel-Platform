
package com.aitravel.repository;

import com.aitravel.entity.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByName(String name);

    Optional<User> findByNameOrEmail(String name, String email);

    boolean existsByName(String name);

    boolean existsByNameIgnoreCase(String name);

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByEmailIgnoreCase(String email);

    Optional<User> findByAuthProviderAndProviderId(
            String authProvider,
            String providerId
    );

    // Count accounts using the same email address.
    long countByEmailIgnoreCase(String email);

    long countByRoleIgnoreCase(String role);
}
