package com.mthimkhuludevs.studentmanagement.services;

import com.mthimkhuludevs.studentmanagement.dto.requests.EnrollmentRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.EnrollmentResponse;

import java.util.List;

public interface EnrollmentService {

    EnrollmentResponse enrollStudent(EnrollmentRequest request);

    List<EnrollmentResponse> getAllEnrollments();

    List<EnrollmentResponse> getStudentEnrollments(Long studentId);

    void deleteEnrollment(Long id);
}
