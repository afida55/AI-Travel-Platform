
package com.aitravel.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

  private static final Logger log =
          LoggerFactory.getLogger(JwtAuthFilter.class);

  private final JwtService jwt;

  public JwtAuthFilter(JwtService jwt) {
    this.jwt = jwt;
  }

  @Override
  protected void doFilterInternal(
          HttpServletRequest req,
          HttpServletResponse res,
          FilterChain chain
  ) throws ServletException, IOException {

    String header = req.getHeader("Authorization");

    if (header != null && header.startsWith("Bearer ")) {
      try {
        Claims claims = jwt.parse(header.substring(7));

        String subject = claims.getSubject();
        String role = claims.get("role", String.class);

        if (subject == null || role == null) {
          log.warn("JWT missing subject or role for {}",
                  req.getRequestURI());
        } else {
          var auth =
                  new UsernamePasswordAuthenticationToken(
                          subject,
                          null,
                          List.of(
                                  new SimpleGrantedAuthority(
                                          "ROLE_" + role
                                  )
                          )
                  );

          SecurityContextHolder.getContext()
                  .setAuthentication(auth);

          log.info("JWT accepted for {} (role: {})",
                  req.getRequestURI(), role);
        }

      } catch (JwtException | IllegalArgumentException e) {
        log.warn("JWT rejected for {}: {}",
                req.getRequestURI(),
                e.getClass().getSimpleName());
      }
    } else {
      log.warn("No Bearer token received for {}",
              req.getRequestURI());
    }

    chain.doFilter(req, res);
  }
}
