package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class LecturerResponse {

    private Long lecturerId;

    private String firstName;

    private String lastName;

    private String email;

    private String department;

    private Long departmentId;

    private String username;
    private String temporaryPassword;
}
