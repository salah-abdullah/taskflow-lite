package com.example.taskflow.task;

import com.example.taskflow.project.Project;
import jakarta.persistence.*;

@Entity
@Table(name = "tasks")
public class Task {

  public enum Status {
    TODO,
    IN_PROGRESS,
    DONE
  }

  public enum Priority {
    LOW,
    MEDIUM,
    HIGH
  }

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, length = 150)
  private String title;

  @Column(columnDefinition = "TEXT")
  private String description;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private Status status = Status.TODO;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private Priority priority = Priority.MEDIUM;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "project_id", nullable = false)
  private Project project;

  protected Task() {}

  public Task(String title, String description, Priority priority, Project project) {
    this.title = title;
    this.description = description;
    this.priority = priority != null ? priority : Priority.MEDIUM;
    this.status = Status.TODO;
    this.project = project;
  }

  public Long getId() {
    return id;
  }

  public String getTitle() {
    return title;
  }

  public String getDescription() {
    return description;
  }

  public Status getStatus() {
    return status;
  }

  public Priority getPriority() {
    return priority;
  }

  public Long getProjectId() {
    return project.getId();
  }

  public void setTitle(String title) {
    this.title = title;
  }

  public void setDescription(String description) {
    this.description = description;
  }

  public void setStatus(Status status) {
    this.status = status;
  }

  public void setPriority(Priority priority) {
    this.priority = priority;
  }
}
