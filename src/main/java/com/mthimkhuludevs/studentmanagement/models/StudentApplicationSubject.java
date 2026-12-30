package com.mthimkhuludevs.studentmanagement.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "student_application_subjects")
@Getter
@Setter
@NoArgsConstructor
public class StudentApplicationSubject {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long subjectResultId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "application_id", nullable = false)
    private StudentApplication application;

    @Column(nullable = false, length = 100)
    private String subjectName;

    @Column(nullable = false)
    private Double mark;
}
