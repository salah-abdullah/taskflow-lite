package com.example.taskflow.project;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, Long> {
  Page<Project> findByOwner_Id(Long ownerId, Pageable pageable);

  long countByOwner_Id(Long ownerId);

  Optional<Project> findByIdAndOwner_Id(Long id, Long ownerId);
}
