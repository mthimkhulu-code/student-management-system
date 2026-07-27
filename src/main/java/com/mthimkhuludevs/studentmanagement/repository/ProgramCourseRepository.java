package com.mthimkhuludevs.studentmanagement.repository;

import com.mthimkhuludevs.studentmanagement.models.ProgramCourse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProgramCourseRepository extends JpaRepository<ProgramCourse, Long> {
}
