package com.example.taskflow.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class ProjectDtos {
  public record CreateProjectRequest(
      @NotBlank @Size(max = 120) String name, @Size(max = 2000) String description) {}

  public record UpdateProjectRequest(
      @Size(max = 120) @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String name,
      @Size(max = 2000) String description) {}

  public record ProjectResponse(Long id, String name, String description, Long ownerId) {
    public static ProjectResponse from(Project p) {
      return new ProjectResponse(p.getId(), p.getName(), p.getDescription(), p.getOwnerId());
    }
  }
}
