package com.mthimkhuludevs.studentmanagement.repository;

import com.mthimkhuludevs.studentmanagement.models.LoginFailureEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;

@Repository
public interface LoginFailureEventRepository extends JpaRepository<LoginFailureEvent, Long> {

    long deleteByFailedAtBefore(Instant failedAt);

    long countByUsernameAndClientIpAndFailedAtAfter(
            String username, String clientIp, Instant failedAt);

    void deleteByUsernameAndClientIpAndFailedAtBefore(
            String username, String clientIp, Instant failedAt);

    void deleteByUsernameAndClientIp(String username, String clientIp);
}
