package com.mthimkhuludevs.studentmanagement.repository;

import java.util.Optional;
import java.util.List;
import com.mthimkhuludevs.studentmanagement.models.LecturerCourse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LecturerCourseRepository extends JpaRepository<LecturerCourse, Long> {

    List<LecturerCourse> findByLecturerLecturerId(Long lecturerId);

    Optional<LecturerCourse> findByLecturerLecturerIdAndCourseCourseId(Long lecturerId, Long courseId);

    boolean existsByCourseCourseId(Long courseId);
}