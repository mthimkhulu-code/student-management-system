package com.mthimkhuludevs.studentmanagement.security;

import com.mthimkhuludevs.studentmanagement.models.LoginFailureEvent;
import com.mthimkhuludevs.studentmanagement.repository.LoginFailureEventRepository;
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
    private LoginFailureEventRepository repository;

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
        assertEquals(5, repository.countByUsernameAndFailedAtAfter(
                "admin", Instant.now().minus(Duration.ofMinutes(15))));
    }

    @Test
    void successfulLoginClearsTheFailedAttempts() {
        for (int i = 0; i < 5; i++) {
            service.recordFailure("student1");
        }

        service.recordSuccess("student1");

        assertFalse(service.isLocked("student1"));
        assertEquals(0, repository.countByUsernameAndFailedAtAfter(
                "student1", Instant.now().minus(Duration.ofMinutes(15))));
    }

    @Test
    void failuresAfterTheLockPeriodStartANewCount() {
        LoginFailureEvent oldEvent = new LoginFailureEvent();
        oldEvent.setUsername("student1");
        oldEvent.setFailedAt(Instant.now().minus(Duration.ofMinutes(16)));
        repository.save(oldEvent);

        assertFalse(service.isLocked("student1"));

        service.recordFailure("student1");

        assertEquals(1, repository.countByUsernameAndFailedAtAfter(
                "student1", Instant.now().minus(Duration.ofMinutes(15))));
    }

    @Test
    void everyConcurrentFailureCanBeStoredAsItsOwnEvent() {
        for (int i = 0; i < 10; i++) {
            service.recordFailure("student2");
        }

        assertEquals(10, repository.countByUsernameAndFailedAtAfter(
                "student2", Instant.now().minus(Duration.ofMinutes(15))));
        assertTrue(service.isLocked("student2"));
    }
}
