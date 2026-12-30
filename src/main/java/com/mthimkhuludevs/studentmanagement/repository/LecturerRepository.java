package com.mthimkhuludevs.studentmanagement.repository;

import java.util.Optional;

import com.mthimkhuludevs.studentmanagement.models.Lecturer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.stereotype.Repository;

@Repository
public interface LecturerRepository extends JpaRepository<Lecturer, Long> {

    @Override
    @EntityGraph(attributePaths = {"department"})
    List<Lecturer> findAll();

    Optional<Lecturer> findByUserUserId(Long userId);

    boolean existsByEmail(String email);

    boolean existsByDepartmentDepartmentId(Long departmentId);
}