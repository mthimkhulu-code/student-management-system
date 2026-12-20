package com.mthimkhuludevs.studentmanagement.repository;

import java.util.Collection;

import com.mthimkhuludevs.studentmanagement.models.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    // Each enrolment is shown with its student, course and grade, so fetch them together.
    @Override
    @EntityGraph(attributePaths = {"student", "course", "grade"})
    List<Enrollment> findAll();

    @EntityGraph(attributePaths = {"student", "course", "grade"})
    List<Enrollment> findByStudentStudentId(Long studentId);

    @EntityGraph(attributePaths = {"student", "course", "grade"})
    List<Enrollment> findByCourseCourseIdIn(Collection<Long> courseIds);

    List<Enrollment> findByCourseCourseId(Long courseId);

    boolean existsByStudentStudentIdAndCourseCourseId(Long studentId, Long courseId);

    boolean existsByStudentStudentIdAndCourseCourseIdIn(Long studentId, Collection<Long> courseIds);

    boolean existsByCourseCourseId(Long courseId);
}
