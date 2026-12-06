package com.mthimkhuludevs.studentmanagement.controllers;

import com.mthimkhuludevs.studentmanagement.dto.requests.ChangePasswordRequest;
import com.mthimkhuludevs.studentmanagement.dto.requests.LoginRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.LoginResponse;
import com.mthimkhuludevs.studentmanagement.services.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        LoginResponse response = authService.login(request);

        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    @PostMapping("/change-password")
    public ResponseEntity<LoginResponse> changePassword(
            @Valid @RequestBody ChangePasswordRequest request) {

        return ResponseEntity.ok(authService.changePassword(request));
    }
}
