package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.ChangePasswordRequest;
import com.mthimkhuludevs.studentmanagement.dto.requests.LoginRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.LoginResponse;
import com.mthimkhuludevs.studentmanagement.dto.response.ProfileResponse;
import com.mthimkhuludevs.studentmanagement.exception.TooManyAttemptsException;
import com.mthimkhuludevs.studentmanagement.models.User;
import com.mthimkhuludevs.studentmanagement.repository.LecturerRepository;
import com.mthimkhuludevs.studentmanagement.repository.StudentRepository;
import com.mthimkhuludevs.studentmanagement.repository.UserRepository;
import com.mthimkhuludevs.studentmanagement.security.AppUserDetails;
import com.mthimkhuludevs.studentmanagement.security.CurrentUser;
import com.mthimkhuludevs.studentmanagement.security.JwtService;
import com.mthimkhuludevs.studentmanagement.security.LoginAttemptService;
import com.mthimkhuludevs.studentmanagement.services.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final LecturerRepository lecturerRepository;
    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptService loginAttempts;
    private final CurrentUser currentUser;

    @Override
    public LoginResponse login(LoginRequest request, String clientIp) {
        if (loginAttempts.isLocked(request.getUsername(), clientIp)) {
            throw new TooManyAttemptsException("Too many failed attempts. Try again in 15 minutes.");
        }
        try {
            authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(
                    request.getUsername(), request.getPassword()));
        } catch (AuthenticationException e) {
            loginAttempts.recordFailure(request.getUsername(), clientIp);
            throw e;
        }
        loginAttempts.recordSuccess(request.getUsername(), clientIp);

        User user = userRepository.findByUsername(request.getUsername()).orElseThrow();
        return respond(user, "Login successful.");
    }

    @Override
    public LoginResponse changePassword(ChangePasswordRequest request) {
        User user = currentUser.user();
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Your current password is incorrect.");
        }
        if (request.getCurrentPassword().equals(request.getNewPassword())) {
            throw new IllegalArgumentException("Choose a password you are not already using.");
        }
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setMustChangePassword(false);
        user.invalidateTokens();
        userRepository.save(user);
        return respond(user, "Password changed.");
    }

    @Override
    public ProfileResponse profile() {
        User user = currentUser.user();
        return ProfileResponse.builder()
                .userId(user.getUserId())
                .username(user.getUsername())
                .email(user.getEmail())
                .role(user.getRole().getRoleName())
                .mustChangePassword(Boolean.TRUE.equals(user.getMustChangePassword()))
                .studentId(studentRepository.findByUserUserId(user.getUserId())
                        .map(s -> s.getStudentId()).orElse(null))
                .lecturerId(lecturerRepository.findByUserUserId(user.getUserId())
                        .map(l -> l.getLecturerId()).orElse(null))
                .build();
    }

    private LoginResponse respond(User user, String message) {
        return LoginResponse.builder()
                .token(jwtService.generateToken(new AppUserDetails(user)))
                .tokenType("Bearer")
                .userId(user.getUserId())
                .username(user.getUsername())
                .email(user.getEmail())
                .role(user.getRole().getRoleName())
                .mustChangePassword(Boolean.TRUE.equals(user.getMustChangePassword()))
                .message(message)
                .build();
    }
}
