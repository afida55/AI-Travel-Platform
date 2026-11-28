package com.aitravel.security;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
@Service
public class JwtService {
  private final SecretKey key; private final long expiryMs;
  public JwtService(@Value("${app.jwt.secret}") String secret,@Value("${app.jwt.expiry-minutes}") long minutes){
    this.key=Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)); this.expiryMs=minutes*60_000; }
  public String generate(String name,String role){
    return Jwts.builder().subject(name).claim("role",role).issuedAt(new Date()).expiration(new Date(System.currentTimeMillis()+expiryMs)).signWith(key).compact(); }
  public Claims parse(String token){ return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload(); }
}
