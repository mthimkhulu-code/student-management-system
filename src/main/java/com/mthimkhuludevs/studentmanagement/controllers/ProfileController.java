package com.mthimkhuludevs.studentmanagement.controllers;

import com.mthimkhuludevs.studentmanagement.dto.response.ProfileResponse;
import com.mthimkhuludevs.studentmanagement.services.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class ProfileController {

    private final AuthService authService;

    @GetMapping("/api/me")
    public ProfileResponse me() {
        return authService.profile();
    }
}
