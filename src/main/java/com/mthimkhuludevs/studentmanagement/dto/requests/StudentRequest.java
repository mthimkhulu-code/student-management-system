package com.mthimkhuludevs.studentmanagement.dto.requests;

import lombok.Data;

import java.time.LocalDate;

@Data
public class StudentRequest {

    private String studentNumber;

    private String firstName;

    private String lastName;

    private String email;

    private String phone;

    private LocalDate dateOfBirth;

    private String gender;

    private String address;

    private Integer yearLevel;

    private String status;

    private Long programId;
}
