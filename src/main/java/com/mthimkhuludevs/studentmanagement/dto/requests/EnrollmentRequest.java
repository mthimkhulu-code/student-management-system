package com.mthimkhuludevs.studentmanagement.dto.requests;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class EnrollmentRequest {

    // Send studentId or studentNumber. Lecturers cannot browse students outside
    // their own courses, so they identify a new student by student number.
    private Long studentId;

    private String studentNumber;

    @NotNull
    private Long courseId;
}
