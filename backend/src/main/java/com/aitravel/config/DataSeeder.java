package com.aitravel.config;
import com.aitravel.entity.User;
import com.aitravel.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
/** Creates the admin account on first start. Change ADMIN_PASSWORD outside development. */
@Component
public class DataSeeder implements CommandLineRunner {
  private final UserRepository users; private final PasswordEncoder encoder; private final String adminPassword;
  public DataSeeder(UserRepository users,PasswordEncoder encoder,@Value("${app.admin.password}") String adminPassword){ this.users=users; this.encoder=encoder; this.adminPassword=adminPassword; }
  @Override public void run(String... args){
    if(!users.existsByName("admin")){ User u=new User(); u.setName("admin"); u.setPasswordHash(encoder.encode(adminPassword)); u.setRole("ADMIN"); users.save(u); }
  }
}
