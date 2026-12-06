package com.mthimkhuludevs.studentmanagement.services;

import com.mthimkhuludevs.studentmanagement.dto.requests.ProgramRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.ProgramResponse;

import java.util.List;

public interface ProgramService {

    ProgramResponse createProgram(ProgramRequest request);

    ProgramResponse updateProgram(Long id, ProgramRequest request);

    ProgramResponse getProgramById(Long id);

    List<ProgramResponse> getAllPrograms();

    void deleteProgram(Long id);

    List<Long> getCourseIds(Long programId);

    void addCourse(Long programId, Long courseId);

    void removeCourse(Long programId, Long courseId);
}
