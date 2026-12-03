package com.example.taskflow.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Bootstrap for the first admin: when ADMIN_EMAIL and ADMIN_PASSWORD are set, that account is
 * created as ADMIN if missing, or promoted if it already exists (its password is never touched).
 * Mirrors AdminSeedService in the Nest API.
 */
@Component
public class AdminSeeder implements ApplicationRunner {

  private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

  private final UserRepository userRepository;
  private final PasswordEncoder passwordEncoder;
  private final String adminEmail;
  private final String adminPassword;

  public AdminSeeder(
      UserRepository userRepository,
      PasswordEncoder passwordEncoder,
      @Value("${app.admin.email:}") String adminEmail,
      @Value("${app.admin.password:}") String adminPassword) {
    this.userRepository = userRepository;
    this.passwordEncoder = passwordEncoder;
    this.adminEmail = adminEmail.strip().toLowerCase();
    this.adminPassword = adminPassword;
  }

  @Override
  public void run(ApplicationArguments args) {
    if (adminEmail.isEmpty() && adminPassword.isEmpty()) return;
    if (adminEmail.isEmpty() || adminPassword.isEmpty()) {
      throw new IllegalStateException("ADMIN_EMAIL and ADMIN_PASSWORD must be set together.");
    }
    if (adminEmail.length() > 150 || !adminEmail.matches("[^@\s]+@[^@\s]+")) {
      throw new IllegalStateException("ADMIN_EMAIL is not a valid email address.");
    }
    if (adminPassword.length() < 8 || adminPassword.length() > 72) {
      throw new IllegalStateException("ADMIN_PASSWORD must be 8 to 72 characters long.");
    }

    var existing = userRepository.findByEmail(adminEmail);
    if (existing.isPresent()) {
      User user = existing.get();
      if (user.getRole() != User.Role.ADMIN) {
        user.setRole(User.Role.ADMIN);
        userRepository.save(user);
        log.info("Promoted {} to ADMIN", adminEmail);
      }
      return;
    }
    try {
      userRepository.save(
          new User("Admin", adminEmail, passwordEncoder.encode(adminPassword), User.Role.ADMIN));
      log.info("Created admin {}", adminEmail);
    } catch (DataIntegrityViolationException e) {
      // Both APIs start together and share the database: the other one may have just created it.
      if (!userRepository.existsByEmail(adminEmail)) throw e;
    }
  }
}
