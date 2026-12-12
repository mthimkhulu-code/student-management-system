package com.mthimkhuludevs.studentmanagement.security;

import com.mthimkhuludevs.studentmanagement.models.LoginAttempt;
import com.mthimkhuludevs.studentmanagement.repository.LoginAttemptRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class LoginAttemptService {

    private static final int MAX_FAILURES = 5;
    private static final Duration LOCK_TIME = Duration.ofMinutes(15);

    private final LoginAttemptRepository loginAttemptRepository;

    @Transactional(readOnly = true)
    public boolean isLocked(String username) {
        return loginAttemptRepository.findById(key(username))
                .filter(attempt -> !attempt.getLastFailedAt().plus(LOCK_TIME).isBefore(Instant.now()))
                .map(attempt -> attempt.getFailedAttempts() >= MAX_FAILURES)
                .orElse(false);
    }

    @Transactional
    public void recordFailure(String username) {
        String normalizedUsername = key(username);
        Instant now = Instant.now();

        LoginAttempt attempt = loginAttemptRepository.findById(normalizedUsername)
                .orElseGet(() -> {
                    LoginAttempt newAttempt = new LoginAttempt();
                    newAttempt.setUsername(normalizedUsername);
                    newAttempt.setFailedAttempts(0);
                    return newAttempt;
                });

        boolean lockPeriodExpired = attempt.getLastFailedAt() == null
                || attempt.getLastFailedAt().plus(LOCK_TIME).isBefore(now);

        attempt.setFailedAttempts(lockPeriodExpired ? 1 : attempt.getFailedAttempts() + 1);
        attempt.setLastFailedAt(now);
        loginAttemptRepository.save(attempt);
    }

    @Transactional
    public void recordSuccess(String username) {
        loginAttemptRepository.deleteById(key(username));
    }

    private String key(String username) {
        return username.toLowerCase(Locale.ROOT);
    }
}
