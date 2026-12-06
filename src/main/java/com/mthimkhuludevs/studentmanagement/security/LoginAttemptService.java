package com.mthimkhuludevs.studentmanagement.security;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Slows down password guessing. Kept in memory, so it resets when the app restarts. */
@Service
public class LoginAttemptService {

    private static final int MAX_FAILURES = 5;
    private static final Duration LOCK_TIME = Duration.ofMinutes(15);

    private record Attempts(int failures, Instant last) {
    }

    private final Map<String, Attempts> attempts = new ConcurrentHashMap<>();

    public boolean isLocked(String username) {
        Attempts current = attempts.get(key(username));
        if (current == null) {
            return false;
        }
        if (current.last().plus(LOCK_TIME).isBefore(Instant.now())) {
            attempts.remove(key(username));
            return false;
        }
        return current.failures() >= MAX_FAILURES;
    }

    public void recordFailure(String username) {
        attempts.merge(key(username), new Attempts(1, Instant.now()),
                (old, one) -> new Attempts(old.failures() + 1, one.last()));
    }

    public void recordSuccess(String username) {
        attempts.remove(key(username));
    }

    private String key(String username) {
        return username.toLowerCase(Locale.ROOT);
    }
}
