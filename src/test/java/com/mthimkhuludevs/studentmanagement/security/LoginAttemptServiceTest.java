package com.mthimkhuludevs.studentmanagement.security;

import com.mthimkhuludevs.studentmanagement.models.LoginAttempt;
import com.mthimkhuludevs.studentmanagement.repository.LoginAttemptRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class LoginAttemptServiceTest {

    private LoginAttemptRepository repository;
    private LoginAttemptService service;
    private final Map<String, LoginAttempt> storedAttempts = new HashMap<>();

    @BeforeEach
    void setUp() {
        repository = mock(LoginAttemptRepository.class);

        when(repository.findById(anyString()))
                .thenAnswer(invocation ->
                        Optional.ofNullable(storedAttempts.get(invocation.getArgument(0))));

        when(repository.save(any(LoginAttempt.class)))
                .thenAnswer(invocation -> {
                    LoginAttempt attempt = invocation.getArgument(0);
                    storedAttempts.put(attempt.getUsername(), attempt);
                    return attempt;
                });

        doAnswer(invocation -> {
            storedAttempts.remove(invocation.getArgument(0));
            return null;
        }).when(repository).deleteById(anyString());

        service = new LoginAttemptService(repository);
    }

    @Test
    void locksAfterFiveFailuresRegardlessOfUsernameCase() {
        for (int i = 0; i < 4; i++) {
            service.recordFailure("Admin");
        }

        assertFalse(service.isLocked("admin"));

        service.recordFailure("ADMIN");

        assertTrue(service.isLocked("admin"));
    }

    @Test
    void successfulLoginClearsTheFailedAttempts() {
        for (int i = 0; i < 5; i++) {
            service.recordFailure("student1");
        }

        service.recordSuccess("student1");

        assertFalse(service.isLocked("student1"));
        assertFalse(storedAttempts.containsKey("student1"));
    }

    @Test
    void failuresAfterTheLockPeriodStartANewCount() {
        LoginAttempt oldAttempt = new LoginAttempt();
        oldAttempt.setUsername("student1");
        oldAttempt.setFailedAttempts(5);
        oldAttempt.setLastFailedAt(Instant.now().minus(Duration.ofMinutes(16)));
        storedAttempts.put("student1", oldAttempt);

        assertFalse(service.isLocked("student1"));

        service.recordFailure("student1");

        assertEquals(1, storedAttempts.get("student1").getFailedAttempts());
    }
}
