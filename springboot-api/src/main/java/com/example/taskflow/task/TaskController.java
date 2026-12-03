package com.example.taskflow.task;

import com.example.taskflow.common.PagedResponse;
import com.example.taskflow.task.TaskDtos.*;
import com.example.taskflow.user.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@PreAuthorize("hasAnyRole('USER', 'ADMIN')")
public class TaskController {

  private final TaskService taskService;

  public TaskController(TaskService taskService) {
    this.taskService = taskService;
  }

  @GetMapping("/tasks")
  public PagedResponse<TaskResponse> findAll(
      @RequestParam(required = false) @Min(1) Long projectId,
      @RequestParam(required = false) Task.Status status,
      @RequestParam(required = false) Task.Priority priority,
      @RequestParam(required = false) @Size(max = 100) String search,
      @RequestParam(defaultValue = "1") @Min(1) int page,
      @RequestParam(defaultValue = "10") @Min(1) @Max(100) int limit,
      @AuthenticationPrincipal AuthUser user) {
    return taskService.findAll(projectId, status, priority, search, page, limit, user);
  }

  @GetMapping("/projects/{projectId}/tasks")
  public PagedResponse<TaskResponse> findByProject(
      @PathVariable Long projectId,
      @RequestParam(required = false) Task.Status status,
      @RequestParam(required = false) Task.Priority priority,
      @RequestParam(required = false) @Size(max = 100) String search,
      @RequestParam(defaultValue = "1") @Min(1) int page,
      @RequestParam(defaultValue = "10") @Min(1) @Max(100) int limit,
      @AuthenticationPrincipal AuthUser user) {
    return taskService.findByProject(projectId, status, priority, search, page, limit, user);
  }

  @PostMapping("/projects/{projectId}/tasks")
  @ResponseStatus(HttpStatus.CREATED)
  public TaskResponse createForProject(
      @PathVariable Long projectId,
      @Valid @RequestBody CreateTaskRequest req,
      @AuthenticationPrincipal AuthUser user) {
    return taskService.createForProject(projectId, req, user);
  }

  @PatchMapping("/tasks/{id}")
  public TaskResponse update(
      @PathVariable Long id,
      @Valid @RequestBody UpdateTaskRequest req,
      @AuthenticationPrincipal AuthUser user) {
    return taskService.update(id, req, user);
  }

  @DeleteMapping("/tasks/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void remove(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
    taskService.remove(id, user);
  }
}
