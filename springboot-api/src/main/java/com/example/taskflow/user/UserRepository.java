package com.example.taskflow.user;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {
  Optional<User> findByEmail(String email);

  boolean existsByEmail(String email);

  /** Null role means "any role"; pattern matches name or email (lower-case, '!' escapes). */
  @Query(
      """
        SELECT u FROM User u
        WHERE (:role IS NULL OR u.role = :role)
          AND (LOWER(u.name) LIKE :pattern ESCAPE '!' OR LOWER(u.email) LIKE :pattern ESCAPE '!')
        """)
  Page<User> findFiltered(
      @Param("role") User.Role role, @Param("pattern") String pattern, Pageable pageable);
}
