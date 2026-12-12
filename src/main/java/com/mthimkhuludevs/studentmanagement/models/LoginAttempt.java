package com.mthimkhuludevs.studentmanagement.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "login_attempts")
@Getter
@Setter
@NoArgsConstructor
public class LoginAttempt {

    @Id
    @Column(length = 100)
    private String username;

    @Column(nullable = false)
    private int failedAttempts;

    @Column(nullable = false)
    private Instant lastFailedAt;
}
