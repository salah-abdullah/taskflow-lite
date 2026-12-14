package com.example.taskflow.user;

import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Deletes refresh tokens whose expiry has passed (used, revoked or not). Revoked tokens that have
 * not expired yet are kept on purpose: replaying one is how token theft is detected. Idempotent,
 * so several instances running it at once is harmless.
 */
@Component
public class RefreshTokenCleanupJob {

  private static final Logger log = LoggerFactory.getLogger(RefreshTokenCleanupJob.class);

  private final RefreshTokenRepository repository;

  public RefreshTokenCleanupJob(RefreshTokenRepository repository) {
    this.repository = repository;
  }

  @Scheduled(initialDelay = 60_000, fixedDelay = 3_600_000)
  @Transactional
  public void purgeExpired() {
    try {
      int count = repository.deleteAllExpired(Instant.now());
      if (count > 0) {
        log.info("Deleted {} expired refresh token(s)", count);
      }
    } catch (RuntimeException e) {
      log.error("Refresh token cleanup failed", e);
    }
  }
}
