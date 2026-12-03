package com.example.taskflow.user;

import com.example.taskflow.project.ProjectRepository;
import com.example.taskflow.task.Task;
import com.example.taskflow.task.TaskRepository;
import com.example.taskflow.user.AuthDtos.ProfileResponse;
import com.example.taskflow.user.AuthDtos.ProfileStats;
import com.example.taskflow.user.AuthDtos.UpdateProfileRequest;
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
