package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse {

    private String token;

    private String tokenType = "Bearer";

    private Long userId;

    private String username;

    private String email;

    private String role;

    private String message;

    private boolean mustChangePassword;
}
