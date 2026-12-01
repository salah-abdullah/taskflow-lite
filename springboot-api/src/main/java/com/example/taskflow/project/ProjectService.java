package com.example.taskflow.project;

import com.example.taskflow.common.PagedResponse;
import com.example.taskflow.project.ProjectDtos.*;
import com.example.taskflow.user.AuthUser;
import com.example.taskflow.user.User;
import com.example.taskflow.user.UserRepository;
import java.util.List;
import java.util.NoSuchElementException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProjectService {

  private final ProjectRepository projectRepository;
  private final UserRepository userRepository;

  public ProjectService(ProjectRepository projectRepository, UserRepository userRepository) {
    this.projectRepository = projectRepository;
    this.userRepository = userRepository;
  }

  public ProjectResponse create(CreateProjectRequest req, AuthUser currentUser) {
    User owner =
        userRepository
            .findById(currentUser.id())
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "The token is invalid or expired"));
    Project saved = projectRepository.save(new Project(req.name(), req.description(), owner));
    return ProjectResponse.from(saved);
  }

  public PagedResponse<ProjectResponse> findAll(AuthUser currentUser, int page, int limit) {
    int safePage = Math.max(1, page);
    int safeLimit = Math.min(Math.max(1, limit), 100);
    Pageable pageable = PageRequest.of(safePage - 1, safeLimit, Sort.by("id").ascending());

    Page<Project> projectPage =
        currentUser.isAdmin()
            ? projectRepository.findAll(pageable)
            : projectRepository.findByOwner_Id(currentUser.id(), pageable);

    List<ProjectResponse> items =
        projectPage.getContent().stream().map(ProjectResponse::from).toList();
    return PagedResponse.from(projectPage, items);
  }

  /**
   * Ownership is checked in the query. A project that belongs to someone else is reported as 404,
   * not 403, so ids can't be probed. Admins can access every project.
   */
  public Project findAccessible(Long projectId, AuthUser currentUser) {
    return (currentUser.isAdmin()
            ? projectRepository.findById(projectId)
            : projectRepository.findByIdAndOwner_Id(projectId, currentUser.id()))
        .orElseThrow(() -> new NoSuchElementException("Project not found"));
  }

  public ProjectResponse findOne(Long projectId, AuthUser currentUser) {
    return ProjectResponse.from(findAccessible(projectId, currentUser));
  }

  public ProjectResponse update(Long projectId, UpdateProjectRequest req, AuthUser currentUser) {
    Project project = findAccessible(projectId, currentUser);
    if (req.name() != null) project.setName(req.name());
    if (req.description() != null) project.setDescription(req.description());
    return ProjectResponse.from(projectRepository.save(project));
  }
}
