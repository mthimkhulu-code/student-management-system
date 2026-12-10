
package com.mthimkhuludevs.studentmanagement.repository;

import com.mthimkhuludevs.studentmanagement.models.Assessment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AssessmentRepository extends JpaRepository<Assessment, Long> {

    List<Assessment> findByCourseCourseId(Long courseId);
}
