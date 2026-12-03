package com.example.taskflow.user;

import com.example.taskflow.user.AuthDtos.ProfileResponse;
import com.example.taskflow.user.AuthDtos.UpdateProfileRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/users")
@PreAuthorize("hasAnyRole('USER', 'ADMIN')")
public class UserController {

  private final UserService userService;

  public UserController(UserService userService) {
    this.userService = userService;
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
