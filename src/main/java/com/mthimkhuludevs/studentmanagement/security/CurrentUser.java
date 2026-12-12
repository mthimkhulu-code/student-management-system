package com.mthimkhuludevs.studentmanagement.security;

import com.mthimkhuludevs.studentmanagement.models.Lecturer;
import com.mthimkhuludevs.studentmanagement.models.Student;
import com.mthimkhuludevs.studentmanagement.models.User;
import com.mthimkhuludevs.studentmanagement.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.stream.Collectors;

/** Answers "who is asking, and which records are theirs?" */
@Component
@RequiredArgsConstructor
public class CurrentUser {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final LecturerRepository lecturerRepository;
    private final LecturerCourseRepository lecturerCourseRepository;
    private final EnrollmentRepository enrollmentRepository;

    public User user() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
            .orElseThrow(() -> new AccessDeniedException("Unknown user."));
    }

    public boolean isAdmin() {
        return hasRole("ADMIN");
    }

    public boolean isLecturer() {
        return hasRole("LECTURER");
    }

    public boolean isStudent() {
        return hasRole("STUDENT");
    }

    public Student student() {
        return studentRepository.findByUserUserId(user().getUserId())
            .orElseThrow(() -> new AccessDeniedException("No student profile."));
    }

    public Lecturer lecturer() {
        return lecturerRepository.findByUserUserId(user().getUserId())
            .orElseThrow(() -> new AccessDeniedException("No lecturer profile."));
    }

    public Set<Long> taughtCourseIds() {
        return lecturerCourseRepository.findByLecturerLecturerId(lecturer().getLecturerId())
            .stream()
            .map(link -> link.getCourse().getCourseId())
            .collect(Collectors.toSet());
    }

    public void requireTeaches(Long courseId) {
        if (isLecturer() && !taughtCourseIds().contains(courseId)) {
            throw new AccessDeniedException("You do not teach this course.");
        }
    }

    private boolean hasRole(String role) {
        return SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream()
            .anyMatch(authority -> role.equals(authority.getAuthority()));
    }

    public void requireEnrolled(Long courseId) {
        if (isStudent() && !enrollmentRepository
                .existsByStudentStudentIdAndCourseCourseId(
                        student().getStudentId(), courseId)) {
            throw new AccessDeniedException(
                    "You are not enrolled in this course."
            );
        }
    }
}
