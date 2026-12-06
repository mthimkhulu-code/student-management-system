package com.mthimkhuludevs.studentmanagement.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LoginAttemptServiceTest {

    @Test
    void locksAfterFiveFailures() {
        LoginAttemptService service = new LoginAttemptService();
        for (int i = 0; i < 4; i++) {
            service.recordFailure("Admin");
        }
        assertFalse(service.isLocked("admin"));
        service.recordFailure("ADMIN");
        assertTrue(service.isLocked("admin"));
    }

    @Test
    void successClearsTheCount() {
        LoginAttemptService service = new LoginAttemptService();
        for (int i = 0; i < 5; i++) {
            service.recordFailure("student1");
        }
        service.recordSuccess("student1");
        assertFalse(service.isLocked("student1"));
    }
}
