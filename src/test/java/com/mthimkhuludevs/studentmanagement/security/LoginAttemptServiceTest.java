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
    void locksAfterFiveFailuresFromTheSameIpRegardlessOfUsernameCase() {
        for (int i = 0; i < 4; i++) {
            service.recordFailure("Admin", "192.0.2.10");
        }

        assertFalse(service.isLocked("admin", "192.0.2.10"));

        service.recordFailure("ADMIN", "192.0.2.10");

        assertTrue(service.isLocked("admin", "192.0.2.10"));
        assertFalse(service.isLocked("admin", "192.0.2.11"));
    }

    @Test
    void successfulLoginClearsFailuresForThatUsernameAndIp() {
        for (int i = 0; i < 5; i++) {
            service.recordFailure("student1", "192.0.2.10");
        }

        service.recordSuccess("student1", "192.0.2.10");

        assertFalse(service.isLocked("student1", "192.0.2.10"));
        assertEquals(0, repository.countByUsernameAndClientIpAndFailedAtAfter(
                "student1", "192.0.2.10", Instant.now().minus(Duration.ofMinutes(15))));
    }

    @Test
    void failuresAfterTheLockPeriodStartANewCount() {
        LoginFailureEvent oldEvent = new LoginFailureEvent();
        oldEvent.setUsername("student1");
        oldEvent.setClientIp("192.0.2.10");
        oldEvent.setFailedAt(Instant.now().minus(Duration.ofMinutes(16)));
        repository.save(oldEvent);

        assertFalse(service.isLocked("student1", "192.0.2.10"));

        service.recordFailure("student1", "192.0.2.10");

        assertEquals(1, repository.countByUsernameAndClientIpAndFailedAtAfter(
                "student1", "192.0.2.10", Instant.now().minus(Duration.ofMinutes(15))));
    }

    @Test
    void cleanupRemovesExpiredEventsAcrossAllUsersAndIps() {
        LoginFailureEvent oldEvent = new LoginFailureEvent();
        oldEvent.setUsername("inactive-user");
        oldEvent.setClientIp("192.0.2.30");
        oldEvent.setFailedAt(Instant.now().minus(Duration.ofMinutes(16)));
        repository.save(oldEvent);

        LoginFailureEvent recentEvent = new LoginFailureEvent();
        recentEvent.setUsername("active-user");
        recentEvent.setClientIp("192.0.2.31");
        recentEvent.setFailedAt(Instant.now());
        repository.save(recentEvent);

        service.cleanupExpiredEvents();

        assertEquals(0, repository.countByUsernameAndClientIpAndFailedAtAfter(
                "inactive-user", "192.0.2.30", Instant.now().minus(Duration.ofMinutes(15))));
        assertEquals(1, repository.countByUsernameAndClientIpAndFailedAtAfter(
                "active-user", "192.0.2.31", Instant.now().minus(Duration.ofMinutes(15))));
    }

    @Test
    void failuresFromDifferentIpsDoNotLockTheAccountForEachOther() {
        for (int i = 0; i < 5; i++) {
            service.recordFailure("student2", "192.0.2." + (i + 1));
        }

        assertFalse(service.isLocked("student2", "192.0.2.20"));
        assertFalse(service.isLocked("student2", "192.0.2.1"));
    }
}
