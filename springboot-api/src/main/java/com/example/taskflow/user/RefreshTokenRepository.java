package com.example.taskflow.user;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<RefreshToken> findByTokenHash(String tokenHash);

  @Modifying(clearAutomatically = true)
  @Query(
      "update RefreshToken r set r.revokedAt = :now where r.userId = :userId and r.revokedAt is null")
  int revokeAllActive(@Param("userId") Long userId, @Param("now") Instant now);

  @Modifying(clearAutomatically = true)
  @Query(
      "update RefreshToken r set r.revokedAt = :now where r.tokenHash = :hash and r.revokedAt is null")
  int revokeByHash(@Param("hash") String hash, @Param("now") Instant now);

  @Modifying(clearAutomatically = true)
  @Query("delete from RefreshToken r where r.userId = :userId and r.expiresAt < :now")
  int deleteExpired(@Param("userId") Long userId, @Param("now") Instant now);

  @Modifying(clearAutomatically = true)
  @Query("delete from RefreshToken r where r.expiresAt < :now")
  int deleteAllExpired(@Param("now") Instant now);
}
