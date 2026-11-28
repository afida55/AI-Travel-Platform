
package com.aitravel.controller;

import static com.aitravel.dto.Dtos.*;

import com.aitravel.service.BookingService;
import jakarta.validation.Valid;
import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
public class BookingController {

  private final BookingService orders;

  public BookingController(BookingService orders) {
    this.orders = orders;
  }

  @PostMapping
  public OrderDto create(
          Authentication a,
          @Valid @RequestBody OrderRequest r
  ) {
    return orders.create(a.getName(), r);
  }

  @GetMapping
  public List<OrderDto> mine(Authentication a) {
    return orders.mine(a.getName());
  }

  @PutMapping("/{id}")
  public OrderDto update(
          Authentication a,
          @PathVariable Long id,
          @Valid @RequestBody UpdateOrderRequest r
  ) {
    return orders.update(a.getName(), id, r);
  }

  @PostMapping("/{id}/cancel")
  public OrderDto cancel(Authentication a, @PathVariable Long id) {
    return orders.cancel(a.getName(), id);
  }
}
