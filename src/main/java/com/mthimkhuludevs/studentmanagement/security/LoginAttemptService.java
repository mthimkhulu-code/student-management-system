package com.mthimkhuludevs.studentmanagement.security;

import com.mthimkhuludevs.studentmanagement.models.LoginFailureEvent;
import com.mthimkhuludevs.studentmanagement.repository.LoginFailureEventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.scheduling.annotation.Scheduled;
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
    public boolean isLocked(String username, String clientIp) {
        Instant cutoff = Instant.now().minus(LOCK_TIME);

        return loginFailureEventRepository.countByUsernameAndClientIpAndFailedAtAfter(
                key(username), ipKey(clientIp), cutoff) >= MAX_FAILURES;
    }

    @Scheduled(fixedRate = 3600000)
    @Transactional
    public void cleanupExpiredEvents() {
        loginFailureEventRepository.deleteByFailedAtBefore(Instant.now().minus(LOCK_TIME));
    }

    @Transactional
    public void recordFailure(String username, String clientIp) {
        String normalizedUsername = key(username);
        String normalizedIp = ipKey(clientIp);
        Instant now = Instant.now();
        Instant cutoff = now.minus(LOCK_TIME);

        loginFailureEventRepository.deleteByUsernameAndClientIpAndFailedAtBefore(
                normalizedUsername, normalizedIp, cutoff);

        LoginFailureEvent event = new LoginFailureEvent();
        event.setUsername(normalizedUsername);
        event.setClientIp(normalizedIp);
        event.setFailedAt(now);

        loginFailureEventRepository.save(event);
    }

    @Transactional
    public void recordSuccess(String username, String clientIp) {
        loginFailureEventRepository.deleteByUsernameAndClientIp(
                key(username), ipKey(clientIp));
    }

    private String key(String username) {
        return username.toLowerCase(Locale.ROOT);
    }

    private String ipKey(String clientIp) {
        return clientIp == null || clientIp.isBlank() ? "unknown" : clientIp;
    }
}
