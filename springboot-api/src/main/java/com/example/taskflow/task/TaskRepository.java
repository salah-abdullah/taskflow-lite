package com.example.taskflow.task;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, Long> {

  @Query(
      """
        SELECT t FROM Task t
        WHERE t.project.id = :projectId
          AND (:status IS NULL OR t.status = :status)
          AND (:priority IS NULL OR t.priority = :priority)
          AND (LOWER(t.title) LIKE :pattern ESCAPE '!'
               OR LOWER(COALESCE(t.description, '')) LIKE :pattern ESCAPE '!')
        """)
  Page<Task> findFilteredByProject(
      @Param("projectId") Long projectId,
      @Param("status") Task.Status status,
      @Param("priority") Task.Priority priority,
      @Param("pattern") String pattern,
      Pageable pageable);

  Optional<Task> findByIdAndProject_Owner_Id(Long id, Long ownerId);

  long countByProject_Owner_IdAndStatus(Long ownerId, Task.Status status);
}
