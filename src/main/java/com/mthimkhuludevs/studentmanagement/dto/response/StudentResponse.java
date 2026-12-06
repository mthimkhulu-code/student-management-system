package com.mthimkhuludevs.studentmanagement.dto.response;

import java.time.LocalDate;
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

    private Long programId;
    private LocalDate dateOfBirth;
    private String gender;
    private String address;

    // Filled in only right after an account is created or reset.
    private String username;
    private String temporaryPassword;
}
