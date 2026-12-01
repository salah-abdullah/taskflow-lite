package com.example.taskflow.user;

/** The authenticated caller, built from the access-token claims (same shape as Nest's AuthUser). */
public record AuthUser(Long id, String email, User.Role role) {
  public boolean isAdmin() {
    return role == User.Role.ADMIN;
  }
}
