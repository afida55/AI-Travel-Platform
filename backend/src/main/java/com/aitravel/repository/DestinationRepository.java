package com.aitravel.repository;

import com.aitravel.entity.Destination;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
public interface DestinationRepository extends JpaRepository<Destination, Long> {

    List<Destination> findByActiveTrue();

    List<Destination> findByFeaturedTrueAndActiveTrue();

    Optional<Destination> findByNameIgnoreCase(String name);

}