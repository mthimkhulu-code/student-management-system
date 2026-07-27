package com.mthimkhuludevs.studentmanagement.services;

import com.mthimkhuludevs.studentmanagement.dto.requests.LecturerRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.LecturerResponse;

import java.util.List;

public interface LecturerService {

    LecturerResponse createLecturer(LecturerRequest request);

    LecturerResponse updateLecturer(Long id, LecturerRequest request);

    LecturerResponse getLecturerById(Long id);

    List<LecturerResponse> getAllLecturers();

    void deleteLecturer(Long id);
}
