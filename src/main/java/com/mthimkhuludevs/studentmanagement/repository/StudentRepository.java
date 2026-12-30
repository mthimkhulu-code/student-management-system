package com.mthimkhuludevs.studentmanagement.repository;

import com.mthimkhuludevs.studentmanagement.models.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {

    /** Loads each student's programme in the same query instead of one query per student. */
    @Override
    @EntityGraph(attributePaths = {"program"})
    List<Student> findAll();

    Optional<Student> findByStudentNumber(String studentNumber);

    List<Student> findByFirstNameContainingIgnoreCase(String firstName);

    List<Student> findByLastNameContainingIgnoreCase(String lastName);

    boolean existsByStudentNumber(String studentNumber);

    boolean existsByEmail(String email);

    Optional<Student> findByUserUserId(Long userId);

    boolean existsByProgramProgramId(Long programId);
}