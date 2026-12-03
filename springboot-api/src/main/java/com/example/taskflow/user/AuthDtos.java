package com.example.taskflow.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class AuthDtos {
  public record RegisterRequest(
      @NotBlank @Size(max = 100) String name,
      @Email @NotBlank @Size(max = 150) String email,
      // 72 is bcrypt's input limit; anything longer would be silently truncated.
      @NotBlank @Size(min = 8, max = 72) String password) {}

  public record LoginRequest(
      @Email @NotBlank @Size(max = 150) String email, @NotBlank @Size(max = 72) String password) {}

  public record RefreshRequest(@NotBlank @Size(max = 200) String refreshToken) {}

  public record UserResponse(Long id, String name, String email, User.Role role) {}

  public record UpdateRoleRequest(@NotNull User.Role role) {}

  /** Both fields optional (partial update); when present they must be valid. */
  public record UpdateProfileRequest(
      @Size(max = 100) @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String name,
      @Email @Size(max = 150) @Pattern(regexp = ".+", message = "must not be empty")
          String email) {}

  public record ProfileStats(
      long projects, long totalTasks, long todo, long inProgress, long done) {}

  public record ProfileResponse(
      Long id, String name, String email, User.Role role, ProfileStats stats) {}

  /** expiresIn is the access-token lifetime in seconds. */
  public record AuthTokenResponse(
      String accessToken, String refreshToken, String tokenType, long expiresIn) {}
}
