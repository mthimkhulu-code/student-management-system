package com.mthimkhuludevs.studentmanagement.dto.requests;

import lombok.Data;

@Data
public class LecturerRequest {

    private String firstName;

    private String lastName;

    private String email;

    private Long departmentId;
}
