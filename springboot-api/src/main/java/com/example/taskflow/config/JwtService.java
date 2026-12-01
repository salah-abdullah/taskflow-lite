package com.example.taskflow.config;

import com.example.taskflow.user.AuthUser;
import com.example.taskflow.user.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jws;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Issues and verifies short-lived access tokens. The format is identical to the Nest API's (HS256,
 * sub = user id, claims email + role) so a token works against either backend.
 */
@Service
public class JwtService {

  private static final int MIN_SECRET_BYTES = 32;

  private final SecretKey key;
  private final long accessTtlSeconds;

  public JwtService(
      @Value("${app.jwt.secret:}") String secret,
      @Value("${app.jwt.access-ttl-minutes:15}") long accessTtlMinutes) {
    if (secret == null || secret.isBlank()) {
      throw new IllegalStateException(
          "JWT_SECRET is not set. Generate one with `openssl rand -base64 48` and put it in .env.");
    }
    byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
    if (bytes.length < MIN_SECRET_BYTES) {
      throw new IllegalStateException(
          "JWT_SECRET must be at least " + MIN_SECRET_BYTES + " bytes long.");
    }
    if (secret.startsWith("change-this")) {
      throw new IllegalStateException(
          "JWT_SECRET is still the example placeholder. Generate a real secret.");
    }
    if (accessTtlMinutes <= 0) {
      throw new IllegalStateException("ACCESS_TOKEN_TTL_MINUTES must be a positive integer.");
    }
    this.key = Keys.hmacShaKeyFor(bytes);
    this.accessTtlSeconds = accessTtlMinutes * 60;
  }

  public long accessTtlSeconds() {
    return accessTtlSeconds;
  }

  public String generateAccessToken(User user) {
    Instant now = Instant.now();
    return Jwts.builder()
        .subject(String.valueOf(user.getId()))
        .claim("email", user.getEmail())
        .claim("role", user.getRole().name())
        .issuedAt(Date.from(now))
        .expiration(Date.from(now.plusSeconds(accessTtlSeconds)))
        // Pinned: jjwt would otherwise pick HS384/HS512 for longer secrets, which Nest wouldn't
        // accept.
        .signWith(key, Jwts.SIG.HS256)
        .compact();
  }

  /**
   * Throws JwtException or IllegalArgumentException if the token is invalid, expired or malformed.
   */
  public AuthUser parse(String token) {
    Jws<Claims> jws = Jwts.parser().verifyWith(key).build().parseSignedClaims(token);
    if (!"HS256".equals(jws.getHeader().getAlgorithm())) {
      throw new JwtException("Unexpected signing algorithm");
    }
    Claims claims = jws.getPayload();
    Long id = Long.valueOf(claims.getSubject());
    String email = claims.get("email", String.class);
    User.Role role = User.Role.valueOf(claims.get("role", String.class));
    return new AuthUser(id, email, role);
  }
}
