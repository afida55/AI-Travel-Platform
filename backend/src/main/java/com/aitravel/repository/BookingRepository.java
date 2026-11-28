package com.aitravel.repository;
import com.aitravel.entity.Booking;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
public interface BookingRepository extends JpaRepository<Booking,Long> {
  List<Booking> findByUserNameOrderByIdDesc(String name);
  List<Booking> findAllByOrderByIdDesc();
}
