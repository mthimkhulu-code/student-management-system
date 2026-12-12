package com.mthimkhuludevs.studentmanagement.services;

import java.util.List;
import com.mthimkhuludevs.studentmanagement.dto.response.GradeResponse;

public interface GradeService {

    GradeResponse recalculateGrade(Long enrollmentId);

    GradeResponse getGrade(Long id);

    void deleteGrade(Long id);

    List<GradeResponse> getAllGrades();
}
