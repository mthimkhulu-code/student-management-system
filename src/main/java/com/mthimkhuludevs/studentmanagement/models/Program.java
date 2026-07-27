package com.mthimkhuludevs.studentmanagement.models;

import jakarta.persistence.*;
import lombok.*;

import java.util.List;

@Entity
@Table(name = "programs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Program {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long programId;

    @Column(nullable = false, unique = true)
    private String programName;

    private Integer duration;

    @OneToMany(mappedBy = "program")
    private List<Student> students;

    @OneToMany(mappedBy = "program")
    private List<ProgramCourse> programCourses;
}