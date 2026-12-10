
package com.mthimkhuludevs.studentmanagement.services;

import com.mthimkhuludevs.studentmanagement.dto.requests.AssessmentRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.AssessmentResponse;

import java.util.List;

public interface AssessmentService {

    AssessmentResponse createAssessment(AssessmentRequest request);

    AssessmentResponse updateAssessment(Long id, AssessmentRequest request);

    AssessmentResponse getAssessment(Long id);

    List<AssessmentResponse> getAssessmentsByCourse(Long courseId);

    void deleteAssessment(Long id);
}
