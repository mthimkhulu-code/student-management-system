package com.mthimkhuludevs.studentmanagement.repository;

import com.mthimkhuludevs.studentmanagement.models.Course;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {

    @Override
    @EntityGraph(attributePaths = {"department"})
    List<Course> findAll();

    Optional<Course> findByCourseCode(String courseCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Course c where c.courseId = :courseId")
    Optional<Course> findByIdForUpdate(@Param("courseId") Long courseId);

    List<Course> findByCourseNameContainingIgnoreCase(String courseName);

    boolean existsByCourseCode(String courseCode);

    boolean existsByDepartmentDepartmentId(Long departmentId);
}
