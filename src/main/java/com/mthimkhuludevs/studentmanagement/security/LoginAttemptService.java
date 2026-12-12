package com.mthimkhuludevs.studentmanagement.security;

import com.mthimkhuludevs.studentmanagement.models.LoginFailureEvent;
import com.mthimkhuludevs.studentmanagement.repository.LoginFailureEventRepository;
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

    private final LoginFailureEventRepository loginFailureEventRepository;

    @Transactional(readOnly = true)
    public boolean isLocked(String username) {
        Instant cutoff = Instant.now().minus(LOCK_TIME);

        return loginFailureEventRepository.countByUsernameAndFailedAtAfter(
                key(username), cutoff) >= MAX_FAILURES;
    }

    @Transactional
    public void recordFailure(String username) {
        String normalizedUsername = key(username);
        Instant now = Instant.now();
        Instant cutoff = now.minus(LOCK_TIME);

        loginFailureEventRepository.deleteByUsernameAndFailedAtBefore(
                normalizedUsername, cutoff);

        LoginFailureEvent event = new LoginFailureEvent();
        event.setUsername(normalizedUsername);
        event.setFailedAt(now);

        loginFailureEventRepository.save(event);
    }

    @Transactional
    public void recordSuccess(String username) {
        loginFailureEventRepository.deleteByUsername(key(username));
    }

    private String key(String username) {
        return username.toLowerCase(Locale.ROOT);
    }
}
