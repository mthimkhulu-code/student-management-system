package com.mthimkhuludevs.studentmanagement.services;

import java.util.List;
import com.mthimkhuludevs.studentmanagement.dto.requests.GradeRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.GradeResponse;

public interface GradeService {

    GradeResponse assignGrade(GradeRequest request);

    GradeResponse updateGrade(Long id, GradeRequest request);

    GradeResponse recalculateGrade(Long enrollmentId);

    GradeResponse getGrade(Long id);

    void deleteGrade(Long id);

    List<GradeResponse> getAllGrades();
}
