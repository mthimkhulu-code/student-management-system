package com.mthimkhuludevs.studentmanagement.repository;

import java.util.Optional;

import com.mthimkhuludevs.studentmanagement.models.Lecturer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LecturerRepository extends JpaRepository<Lecturer, Long> {

    Optional<Lecturer> findByUserUserId(Long userId);

    boolean existsByEmail(String email);

    boolean existsByDepartmentDepartmentId(Long departmentId);
}