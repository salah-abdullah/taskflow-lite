package com.example.taskflow.project;

import com.example.taskflow.common.PagedResponse;
import com.example.taskflow.project.ProjectDtos.*;
import com.example.taskflow.user.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/projects")
@PreAuthorize("hasAnyRole('USER', 'ADMIN')")
public class ProjectController {

  private final ProjectService projectService;

  public ProjectController(ProjectService projectService) {
    this.projectService = projectService;
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public ProjectResponse create(
      @Valid @RequestBody CreateProjectRequest req, @AuthenticationPrincipal AuthUser user) {
    return projectService.create(req, user);
  }

  @GetMapping
  public PagedResponse<ProjectResponse> findAll(
      @AuthenticationPrincipal AuthUser user,
      @RequestParam(defaultValue = "1") @Min(1) int page,
      @RequestParam(defaultValue = "10") @Min(1) @Max(100) int limit) {
    return projectService.findAll(user, page, limit);
  }

  @GetMapping("/{id}")
  public ProjectResponse findOne(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
    return projectService.findOne(id, user);
  }

  @PatchMapping("/{id}")
  public ProjectResponse update(
      @PathVariable Long id,
      @Valid @RequestBody UpdateProjectRequest req,
      @AuthenticationPrincipal AuthUser user) {
    return projectService.update(id, req, user);
  }
}
