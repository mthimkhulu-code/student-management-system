
package com.mthimkhuludevs.studentmanagement.repository;

import com.mthimkhuludevs.studentmanagement.models.AssessmentMark;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AssessmentMarkRepository extends JpaRepository<AssessmentMark, Long> {

    List<AssessmentMark> findByAssessmentAssessmentId(Long assessmentId);

    List<AssessmentMark> findByEnrollmentEnrollmentId(Long enrollmentId);

    Optional<AssessmentMark> findByAssessmentAssessmentIdAndEnrollmentEnrollmentId(
            Long assessmentId, Long enrollmentId
    );
}
