package com.mthimkhuludevs.studentmanagement.models;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "grades")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Grade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long gradeId;

    @OneToOne
    @JoinColumn(name = "enrollment_id", nullable = false, unique = true)
    private Enrollment enrollment;

    private Double assignmentMark;

    private Double testMark;

    private Double examMark;

    private Double finalMark;

    @Column(length = 2)
    private String letterGrade;
}