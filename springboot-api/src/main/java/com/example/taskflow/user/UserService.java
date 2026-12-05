package com.example.taskflow.user;

import com.example.taskflow.common.PagedResponse;
import com.example.taskflow.project.ProjectRepository;
import com.example.taskflow.task.Task;
import com.example.taskflow.task.TaskRepository;
import com.example.taskflow.user.AuthDtos.ProfileResponse;
import com.example.taskflow.user.AuthDtos.ProfileStats;
import com.example.taskflow.user.AuthDtos.UpdateProfileRequest;
import com.example.taskflow.user.AuthDtos.UserResponse;
import java.util.Locale;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserService {

  private final UserRepository userRepository;
  private final ProjectRepository projectRepository;
  private final TaskRepository taskRepository;

  public UserService(
      UserRepository userRepository,
      ProjectRepository projectRepository,
      TaskRepository taskRepository) {
    this.userRepository = userRepository;
    this.projectRepository = projectRepository;
    this.taskRepository = taskRepository;
  }

  /** Updates only the caller's own name/email; role and password are not editable here. */
  @Transactional
  public ProfileResponse updateProfile(AuthUser currentUser, UpdateProfileRequest req) {
    User user =
        userRepository
            .findById(currentUser.id())
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "The token is invalid or expired"));
    if (req.email() != null) {
      String email = req.email().toLowerCase();
      if (!email.equals(user.getEmail())) {
        if (userRepository.existsByEmail(email)) {
          throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }
        user.setEmail(email);
      }
    }
    if (req.name() != null) user.setName(req.name());
    userRepository.save(user);
    return getProfile(currentUser);
  }

  /** Admin only (enforced by the controller): paged list of all users, never with credentials. */
  public PagedResponse<UserResponse> findAll(User.Role role, String search, int page, int limit) {
    int safePage = Math.max(1, page);
    int safeLimit = Math.min(Math.max(1, limit), 100);
    Pageable pageable = PageRequest.of(safePage - 1, safeLimit, Sort.by("id").ascending());
    Page<User> users = userRepository.findFiltered(role, searchPattern(search), pageable);
    return PagedResponse.from(
        users, users.getContent().stream().map(UserService::toResponse).toList());
  }

  /**
   * Admin only. Admins cannot change their own role, so at least one admin always remains. The
   * target's current access token keeps the old role until it expires (it is carried in the JWT).
   */
  @Transactional
  public UserResponse updateRole(AuthUser currentUser, Long id, User.Role role) {
    if (id.equals(currentUser.id())) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot change your own role");
    }
    User user =
        userRepository
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    user.setRole(role);
    return toResponse(userRepository.save(user));
  }

  private static UserResponse toResponse(User user) {
    return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole());
  }

  /** Case-insensitive substring pattern; LIKE wildcards in the input are matched literally. */
  private static String searchPattern(String search) {
    if (search == null || search.isBlank()) return "%";
    String escaped =
        search
            .strip()
            .toLowerCase(Locale.ROOT)
            .replace("!", "!!")
            .replace("%", "!%")
            .replace("_", "!_");
    return "%" + escaped + "%";
  }

  /** The caller's own profile. Stats cover projects they own, for admins too. */
  public ProfileResponse getProfile(AuthUser currentUser) {
    User user =
        userRepository
            .findById(currentUser.id())
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "The token is invalid or expired"));
    long todo = taskRepository.countByProject_Owner_IdAndStatus(user.getId(), Task.Status.TODO);
    long inProgress =
        taskRepository.countByProject_Owner_IdAndStatus(user.getId(), Task.Status.IN_PROGRESS);
    long done = taskRepository.countByProject_Owner_IdAndStatus(user.getId(), Task.Status.DONE);
    ProfileStats stats =
        new ProfileStats(
            projectRepository.countByOwner_Id(user.getId()),
            todo + inProgress + done,
            todo,
            inProgress,
            done);
    return new ProfileResponse(
        user.getId(), user.getName(), user.getEmail(), user.getRole(), stats);
  }
}
