package com.example.taskflow.task;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class TaskDtos {
  public record CreateTaskRequest(
      @NotBlank @Size(max = 150) String title,
      @Size(max = 2000) String description,
      Task.Priority priority) {}

  // Optional fields: null means "leave unchanged", but a title that is present must not be blank.
  public record UpdateTaskRequest(
      @Size(max = 150) @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String title,
      @Size(max = 2000) String description,
      Task.Status status,
      Task.Priority priority) {}

  public record TaskResponse(
      Long id,
      String title,
      String description,
      Task.Status status,
      Task.Priority priority,
      Long projectId) {
    public static TaskResponse from(Task t) {
      return new TaskResponse(
          t.getId(),
          t.getTitle(),
          t.getDescription(),
          t.getStatus(),
          t.getPriority(),
          t.getProjectId());
    }
  }
}
