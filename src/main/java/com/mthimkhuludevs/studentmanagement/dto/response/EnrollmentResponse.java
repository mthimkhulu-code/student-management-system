package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;

@Data
@Builder
public class EnrollmentResponse {

    private Long enrollmentId;

    private String student;

    private String course;

    private LocalDate enrollmentDate;

    private String status;

    private Long studentId;
    private Long courseId;
    private String courseCode;
    private String studentNumber;
}
