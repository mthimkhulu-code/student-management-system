package com.mthimkhuludevs.studentmanagement.dto.requests;

import lombok.Data;

@Data
public class EnrollmentRequest {

    private Long studentId;

    private Long courseId;
}