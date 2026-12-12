package com.mthimkhuludevs.studentmanagement.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "login_failure_events")
@Getter
@Setter
@NoArgsConstructor
public class LoginFailureEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String username;

    @Column(nullable = false, length = 45)
    private String clientIp;

    @Column(nullable = false)
    private Instant failedAt;
}
