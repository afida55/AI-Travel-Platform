
package com.aitravel.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "packages")
@Getter
@Setter
@NoArgsConstructor
public class TravelPackage {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, length = 150)
  private String title;

  @Column(nullable = false, length = 80)
  private String city;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "destination_id", nullable = false)
  private Destination destination;

  @Column(nullable = false, length = 30)
  private String type = "Tour";

  private int days = 1;
  private int price;
  private double rating = 4.5;

  @Column(nullable = false)
  private int discountPercentage = 0;

  @Column(length = 200)
  private String tags = "";

  private int hue;

  @Column(length = 1000)
  private String description;

  @Column(length = 255)
  private String img;
}
