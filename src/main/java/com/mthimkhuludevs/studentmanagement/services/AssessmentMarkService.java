
package com.mthimkhuludevs.studentmanagement.services;

import com.mthimkhuludevs.studentmanagement.dto.requests.AssessmentMarkRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.AssessmentMarkResponse;

import java.util.List;

public interface AssessmentMarkService {

    AssessmentMarkResponse assignMark(AssessmentMarkRequest request);

    AssessmentMarkResponse updateMark(Long id, AssessmentMarkRequest request);

    AssessmentMarkResponse getMark(Long id);

    List<AssessmentMarkResponse> getMarksByAssessment(Long assessmentId);

    List<AssessmentMarkResponse> getMarksByEnrollment(Long enrollmentId);

    void deleteMark(Long id);
}
