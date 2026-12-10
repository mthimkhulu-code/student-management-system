package com.mthimkhuludevs.studentmanagement.models;

import jakarta.persistence.*;
import lombok.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "courses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long courseId;

    @Column(nullable = false, unique = true)
    private String courseCode;

    @Column(nullable = false)
    private String courseName;

    @Column(length = 1000)
    private String description;

    private Integer credits;

    private Integer semester;

    @ManyToOne
    @JoinColumn(name = "department_id")
    private Department department;

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL)
    private List<Enrollment> enrollments;

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL)
    private List<ProgramCourse> programCourses;

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL)
    private List<LecturerCourse> lecturerCourses;

    @OneToMany(mappedBy = "course")
    private List<Assessment> assessments = new ArrayList<>();
}