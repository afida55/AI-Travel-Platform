
package com.aitravel.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "booking_items")
@Getter
@Setter
@NoArgsConstructor
public class BookingItem {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(optional = false)
  @JoinColumn(name = "booking_id")
  private Booking booking;

  @Column(name = "package_id")
  private Long packageId;

  @Column(name = "attraction_id")
  private Long attractionId;

  @Column(name = "item_type", nullable = false, length = 20)
  private String itemType = "PACKAGE";

  @Column(length = 150)
  private String title;

  @Column(name = "travel_date", length = 30)
  private String travelDate;

  private int qty = 1;

  @Column(precision = 10, scale = 2, nullable = false)
  private BigDecimal price;
}