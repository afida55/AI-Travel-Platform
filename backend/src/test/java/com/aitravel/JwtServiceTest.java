package com.aitravel;
import static org.junit.jupiter.api.Assertions.*;
import com.aitravel.security.JwtService;
import org.junit.jupiter.api.Test;
class JwtServiceTest {
  private final JwtService jwt=new JwtService("test-secret-test-secret-test-secret-1234",60);
  @Test void tokenRoundTrip(){ var c=jwt.parse(jwt.generate("amy","USER")); assertEquals("amy",c.getSubject()); assertEquals("USER",c.get("role",String.class)); }
  @Test void tamperedTokenIsRejected(){ assertThrows(Exception.class,()->jwt.parse(jwt.generate("amy","USER")+"x")); }
}
