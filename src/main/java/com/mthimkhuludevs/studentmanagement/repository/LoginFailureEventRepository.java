package com.mthimkhuludevs.studentmanagement.repository;

import com.mthimkhuludevs.studentmanagement.models.LoginFailureEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;

@Repository
public interface LoginFailureEventRepository extends JpaRepository<LoginFailureEvent, Long> {

    long countByUsernameAndFailedAtAfter(String username, Instant failedAt);

    void deleteByUsernameAndFailedAtBefore(String username, Instant failedAt);

    void deleteByUsername(String username);
}
