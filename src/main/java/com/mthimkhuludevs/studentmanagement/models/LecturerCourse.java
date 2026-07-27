package com.mthimkhuludevs.studentmanagement.models;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "lecturer_courses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LecturerCourse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long lecturerCourseId;

    @ManyToOne
    @JoinColumn(name = "lecturer_id", nullable = false)
    private Lecturer lecturer;

    @ManyToOne
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;
}