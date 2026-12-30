package com.mthimkhuludevs.studentmanagement.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StudentApplicationResponse {
    private Long applicationId;
    private String referenceNumber;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private LocalDate dateOfBirth;
    private String gender;
    private String address;
    private Long programId;
    private String program;
    private Integer intendedYearLevel;
    private String personalStatement;
    private List<MatricSubjectResultResponse> matricResults;
    private String status;
    private LocalDateTime submittedAt;
    private LocalDateTime reviewedAt;
    private String rejectionReason;
    private String studentNumber;
    private String username;
    private String temporaryPassword;
}
