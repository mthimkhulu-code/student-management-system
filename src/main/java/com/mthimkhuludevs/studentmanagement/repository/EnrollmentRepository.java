package com.mthimkhuludevs.studentmanagement.repository;

import java.util.Collection;

import com.mthimkhuludevs.studentmanagement.models.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    List<Enrollment> findByStudentStudentId(Long studentId);

    List<Enrollment> findByCourseCourseId(Long courseId);

    List<Enrollment> findByCourseCourseIdIn(Collection<Long> courseIds);

    boolean existsByStudentStudentIdAndCourseCourseId(Long studentId, Long courseId);

    boolean existsByStudentStudentIdAndCourseCourseIdIn(Long studentId, Collection<Long> courseIds);

    boolean existsByCourseCourseId(Long courseId);
}
