
package com.aitravel.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "package_attractions",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uq_package_attraction",
                        columnNames = {"package_id", "attraction_id"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
public class PackageAttraction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "package_id", nullable = false)
    private TravelPackage travelPackage;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "attraction_id", nullable = false)
    private Attraction attraction;

    @Column(name = "day_number", nullable = false)
    private int dayNumber = 1;

    @Column(name = "display_order", nullable = false)
    private int displayOrder = 1;
}
