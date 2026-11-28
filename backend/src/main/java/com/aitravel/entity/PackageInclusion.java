
package com.aitravel.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Entity
@Table(name = "package_inclusions")
@Getter
@Setter
@NoArgsConstructor
public class PackageInclusion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "package_id", nullable = false)
    private TravelPackage travelPackage;

    @Column(name = "item_type", nullable = false, length = 30)
    private String itemType;

    @Column(name = "item_name", nullable = false, length = 150)
    private String itemName;

    @Column(length = 500)
    private String description;

    @Column(name = "is_included", nullable = false)
    private boolean included = true;

    @Column(precision = 10, scale = 2)
    private BigDecimal price;
}
