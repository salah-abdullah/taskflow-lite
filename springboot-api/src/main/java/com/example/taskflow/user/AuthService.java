package com.example.taskflow.user;

import com.example.taskflow.config.JwtService;
import com.example.taskflow.user.AuthDtos.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

  private static final SecureRandom RANDOM = new SecureRandom();

  private final UserRepository userRepository;
  private final RefreshTokenRepository refreshTokenRepository;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwtService;
  private final Duration refreshTtl;
  // Compared against when the email is unknown so that response time doesn't reveal which emails
  // exist.
  private final String dummyHash;

  public AuthService(
      UserRepository userRepository,
      RefreshTokenRepository refreshTokenRepository,
      PasswordEncoder passwordEncoder,
      JwtService jwtService,
      @Value("${app.jwt.refresh-ttl-days:7}") long refreshTtlDays) {
    if (refreshTtlDays <= 0) {
      throw new IllegalStateException("REFRESH_TOKEN_TTL_DAYS must be a positive integer.");
    }
    this.userRepository = userRepository;
    this.refreshTokenRepository = refreshTokenRepository;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
    this.refreshTtl = Duration.ofDays(refreshTtlDays);
    this.dummyHash = passwordEncoder.encode("timing-equalizer");
  }

  public UserResponse register(RegisterRequest req) {
    String normalizedEmail = req.email().toLowerCase();
    if (userRepository.existsByEmail(normalizedEmail)) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
    }
    User saved =
        userRepository.save(
            new User(
                req.name(),
                normalizedEmail,
                passwordEncoder.encode(req.password()),
                User.Role.USER));
    return new UserResponse(saved.getId(), saved.getName(), saved.getEmail(), saved.getRole());
  }

  @Transactional
  public AuthTokenResponse login(LoginRequest req) {
    Optional<User> found = userRepository.findByEmail(req.email().toLowerCase());
    boolean passwordOk =
        passwordEncoder.matches(req.password(), found.map(User::getPasswordHash).orElse(dummyHash));
    if (found.isEmpty() || !passwordOk) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
    }
    User user = found.get();
    refreshTokenRepository.deleteExpired(user.getId(), Instant.now());
    return issueTokens(user);
  }

  /**
   * Rotates the refresh token: the presented one is revoked and a new pair is issued. Presenting an
   * already-revoked token means it was stolen or replayed, so every active session of that user is
   * revoked (hence noRollbackFor: that revoke must commit).
   */
  @Transactional(noRollbackFor = ResponseStatusException.class)
  public AuthTokenResponse refresh(String rawToken) {
    ResponseStatusException invalid =
        new ResponseStatusException(
            HttpStatus.UNAUTHORIZED, "The refresh token is invalid or expired");
    Instant now = Instant.now();

    RefreshToken stored =
        refreshTokenRepository.findByTokenHash(sha256(rawToken)).orElseThrow(() -> invalid);
    if (stored.getRevokedAt() != null) {
      refreshTokenRepository.revokeAllActive(stored.getUserId(), now);
      throw invalid;
    }
    if (!stored.getExpiresAt().isAfter(now)) {
      throw invalid;
    }
    User user = userRepository.findById(stored.getUserId()).orElseThrow(() -> invalid);

    stored.revoke(now);
    refreshTokenRepository.save(stored);
    return issueTokens(user);
  }

  /** Idempotent: unknown or already-revoked tokens are ignored. */
  @Transactional
  public void logout(String rawToken) {
    refreshTokenRepository.revokeByHash(sha256(rawToken), Instant.now());
  }

  private AuthTokenResponse issueTokens(User user) {
    byte[] bytes = new byte[48];
    RANDOM.nextBytes(bytes);
    String refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    refreshTokenRepository.save(
        new RefreshToken(user.getId(), sha256(refreshToken), Instant.now().plus(refreshTtl)));

    return new AuthTokenResponse(
        jwtService.generateAccessToken(user),
        refreshToken,
        "Bearer",
        jwtService.accessTtlSeconds());
  }

  private static String sha256(String value) {
    try {
      byte[] digest =
          MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
      return HexFormat.of().formatHex(digest);
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }
}
