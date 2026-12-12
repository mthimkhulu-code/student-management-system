package com.mthimkhuludevs.studentmanagement.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import com.mthimkhuludevs.studentmanagement.models.Grade;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface GradeRepository extends JpaRepository<Grade, Long> {

    List<Grade> findByEnrollmentStudentStudentId(Long studentId);

    List<Grade> findByEnrollmentCourseCourseIdIn(Collection<Long> courseIds);

    boolean existsByEnrollmentEnrollmentId(Long enrollmentId);

    Optional<Grade> findByEnrollmentEnrollmentId(Long enrollmentId);
}
