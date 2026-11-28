package com.aitravel.entity;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.*;
import lombok.*;
import java.math.BigDecimal;
@Entity @Table(name="bookings") @Getter @Setter @NoArgsConstructor
public class Booking {
  @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
  @ManyToOne(optional=false) @JoinColumn(name="user_id") private User user;
  @Column(precision = 12, scale = 2, nullable = false)
  private BigDecimal total;
  @Column(length=20) private String status = "Pending";
  @Column(name="created_at") private LocalDateTime createdAt=LocalDateTime.now();
  @Column(name="contact_name",length=100) private String contactName;
  @Column(name="contact_phone",length=40) private String contactPhone;
  @OneToMany(mappedBy="booking",cascade=CascadeType.ALL,orphanRemoval=true,fetch=FetchType.EAGER) private List<BookingItem> items=new ArrayList<>();
}
