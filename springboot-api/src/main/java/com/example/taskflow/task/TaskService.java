package com.example.taskflow.task;

import com.example.taskflow.common.PagedResponse;
import com.example.taskflow.project.Project;
import com.example.taskflow.project.ProjectService;
import com.example.taskflow.task.TaskDtos.*;
import com.example.taskflow.user.AuthUser;
import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

@Service
public class TaskService {

  private final TaskRepository taskRepository;
  private final ProjectService projectService;

  public TaskService(TaskRepository taskRepository, ProjectService projectService) {
    this.taskRepository = taskRepository;
    this.projectService = projectService;
  }

  /** Ownership is part of the query; someone else's task looks the same as a missing one. */
  private Task findAccessibleTask(Long taskId, AuthUser currentUser) {
    return (currentUser.isAdmin()
            ? taskRepository.findById(taskId)
            : taskRepository.findByIdAndProject_Owner_Id(taskId, currentUser.id()))
        .orElseThrow(() -> new NoSuchElementException("Task not found"));
  }

  public PagedResponse<TaskResponse> findByProject(
      Long projectId,
      Task.Status status,
      Task.Priority priority,
      String search,
      int page,
      int limit,
      AuthUser currentUser) {
    projectService.findAccessible(projectId, currentUser);
    return list(projectId, null, status, priority, search, page, limit);
  }

  /** All tasks the caller may see (admins: everyone's), optionally narrowed to one project. */
  public PagedResponse<TaskResponse> findAll(
      Long projectId,
      Task.Status status,
      Task.Priority priority,
      String search,
      int page,
      int limit,
      AuthUser currentUser) {
    if (projectId != null) {
      projectService.findAccessible(projectId, currentUser);
      return list(projectId, null, status, priority, search, page, limit);
    }
    // Ownership is part of the query, like everywhere else.
    Long ownerId = currentUser.isAdmin() ? null : currentUser.id();
    return list(null, ownerId, status, priority, search, page, limit);
  }

  private PagedResponse<TaskResponse> list(
      Long projectId,
      Long ownerId,
      Task.Status status,
      Task.Priority priority,
      String search,
      int page,
      int limit) {
    int safePage = Math.max(1, page);
    int safeLimit = Math.min(Math.max(1, limit), 100);
    Pageable pageable = PageRequest.of(safePage - 1, safeLimit, Sort.by("id").ascending());

    Page<Task> taskPage =
        taskRepository.findFiltered(
            projectId, ownerId, status, priority, searchPattern(search), pageable);
    List<TaskResponse> items = taskPage.getContent().stream().map(TaskResponse::from).toList();
    return PagedResponse.from(taskPage, items);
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

  public TaskResponse createForProject(
      Long projectId, CreateTaskRequest req, AuthUser currentUser) {
    Project project = projectService.findAccessible(projectId, currentUser);
    Task saved =
        taskRepository.save(new Task(req.title(), req.description(), req.priority(), project));
    return TaskResponse.from(saved);
  }

  public TaskResponse update(Long taskId, UpdateTaskRequest req, AuthUser currentUser) {
    Task task = findAccessibleTask(taskId, currentUser);

    if (req.title() != null) task.setTitle(req.title());
    if (req.description() != null) task.setDescription(req.description());
    if (req.status() != null) task.setStatus(req.status());
    if (req.priority() != null) task.setPriority(req.priority());

    return TaskResponse.from(taskRepository.save(task));
  }

  public void remove(Long taskId, AuthUser currentUser) {
    taskRepository.delete(findAccessibleTask(taskId, currentUser));
  }
}
