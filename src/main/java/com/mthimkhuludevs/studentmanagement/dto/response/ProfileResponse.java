package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProfileResponse {
    private Long userId;
    private String username;
    private String email;
    private String role;
    private boolean mustChangePassword;
    private Long studentId;
    private Long lecturerId;
}
