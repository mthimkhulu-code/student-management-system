package com.mthimkhuludevs.studentmanagement.security;

import com.mthimkhuludevs.studentmanagement.models.LoginAttempt;
import com.mthimkhuludevs.studentmanagement.repository.LoginAttemptRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.Duration;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
class LoginAttemptServiceTest {

    @Autowired
    private LoginAttemptRepository repository;

    @Autowired
    private LoginAttemptService service;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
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
        assertFalse(repository.existsById("student1"));
    }

    @Test
    void failuresAfterTheLockPeriodStartANewCount() {
        LoginAttempt oldAttempt = new LoginAttempt();
        oldAttempt.setUsername("student1");
        oldAttempt.setFailedAttempts(5);
        oldAttempt.setLastFailedAt(Instant.now().minus(Duration.ofMinutes(16)));
        repository.save(oldAttempt);

        assertFalse(service.isLocked("student1"));

        service.recordFailure("student1");

        assertEquals(1, repository.findById("student1").orElseThrow().getFailedAttempts());
    }
}
