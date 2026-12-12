package com.mthimkhuludevs.studentmanagement.repository;

import java.util.Optional;
import java.util.List;
import com.mthimkhuludevs.studentmanagement.models.ProgramCourse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProgramCourseRepository extends JpaRepository<ProgramCourse, Long> {

    List<ProgramCourse> findByProgramProgramId(Long programId);

    Optional<ProgramCourse> findByProgramProgramIdAndCourseCourseId(Long programId, Long courseId);

    boolean existsByProgramProgramId(Long programId);

    boolean existsByCourseCourseId(Long courseId);
}