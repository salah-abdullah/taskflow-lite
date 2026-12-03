package com.example.taskflow.user;

import com.example.taskflow.common.PagedResponse;
import com.example.taskflow.user.AuthDtos.ProfileResponse;
import com.example.taskflow.user.AuthDtos.UpdateProfileRequest;
import com.example.taskflow.user.AuthDtos.UpdateRoleRequest;
import com.example.taskflow.user.AuthDtos.UserResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/users")
@PreAuthorize("hasAnyRole('USER', 'ADMIN')")
public class UserController {

  private final UserService userService;

  public UserController(UserService userService) {
    this.userService = userService;
  }

  @GetMapping
  @PreAuthorize("hasRole('ADMIN')")
  public PagedResponse<UserResponse> findAll(
      @RequestParam(required = false) User.Role role,
      @RequestParam(required = false) @Size(max = 100) String search,
      @RequestParam(defaultValue = "1") @Min(1) int page,
      @RequestParam(defaultValue = "10") @Min(1) @Max(100) int limit) {
    return userService.findAll(role, search, page, limit);
  }

  @PatchMapping("/{id}/role")
  @PreAuthorize("hasRole('ADMIN')")
  public UserResponse updateRole(
      @PathVariable Long id,
      @Valid @RequestBody UpdateRoleRequest req,
      @AuthenticationPrincipal AuthUser user) {
    return userService.updateRole(user, id, req.role());
  }

  @GetMapping("/me")
  public ProfileResponse me(@AuthenticationPrincipal AuthUser user) {
    return userService.getProfile(user);
  }

  @PatchMapping("/me")
  public ProfileResponse updateMe(
      @Valid @RequestBody UpdateProfileRequest req, @AuthenticationPrincipal AuthUser user) {
    return userService.updateProfile(user, req);
  }
}
