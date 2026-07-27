package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StudentResponse {

    private Long studentId;

    private String studentNumber;

    private String firstName;

    private String lastName;

    private String email;

    private String phone;

    private String program;

    private Integer yearLevel;

    private String status;
}