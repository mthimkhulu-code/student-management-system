package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.EnrollmentRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.EnrollmentResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Course;
import com.mthimkhuludevs.studentmanagement.models.Enrollment;
import com.mthimkhuludevs.studentmanagement.models.Student;
import com.mthimkhuludevs.studentmanagement.repository.CourseRepository;
import com.mthimkhuludevs.studentmanagement.repository.EnrollmentRepository;
import com.mthimkhuludevs.studentmanagement.repository.StudentRepository;
import com.mthimkhuludevs.studentmanagement.security.CurrentUser;
import com.mthimkhuludevs.studentmanagement.services.EnrollmentService;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class EnrollmentServiceImpl implements EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final CurrentUser currentUser;

    @Override
    public EnrollmentResponse enrollStudent(EnrollmentRequest request) {
        // Check the course first, so nobody can look up students through a course they do not teach.
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        currentUser.requireTeaches(course.getCourseId());
        Student student = findStudent(request);
        if (enrollmentRepository.existsByStudentStudentIdAndCourseCourseId(
                student.getStudentId(), course.getCourseId())) {
            throw new IllegalArgumentException("That student is already enrolled in this course.");
        }

        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        enrollment.setEnrollmentDate(LocalDate.now());
        enrollment.setStatus("ACTIVE");
        return mapToResponse(enrollmentRepository.save(enrollment));
    }

    @Override
    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getAllEnrollments() {
        List<Enrollment> visible;
        if (currentUser.isStudent()) {
            visible = enrollmentRepository.findByStudentStudentId(currentUser.student().getStudentId());
        } else if (currentUser.isLecturer()) {
            Set<Long> courses = currentUser.taughtCourseIds();
            visible = courses.isEmpty() ? List.of() : enrollmentRepository.findByCourseCourseIdIn(courses);
        } else if (currentUser.isAdmin()) {
            visible = enrollmentRepository.findAll();
        } else {
            throw new AccessDeniedException("You do not have permission to view enrolments.");
        }
        return visible.stream().map(this::mapToResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getStudentEnrollments(Long studentId) {
        if (currentUser.isStudent() && !currentUser.student().getStudentId().equals(studentId)) {
            throw new AccessDeniedException("Students can only view their own enrolments.");
        }
        return getAllEnrollments().stream()
                .filter(e -> e.getStudentId().equals(studentId))
                .toList();
    }

    @Override
    public void deleteEnrollment(Long id) {
        Enrollment enrollment = enrollmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found."));
        enrollmentRepository.delete(enrollment);
    }

    private Student findStudent(EnrollmentRequest request) {
        if (request.getStudentId() != null) {
            return studentRepository.findById(request.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found."));
        }
        String number = request.getStudentNumber() == null ? "" : request.getStudentNumber().trim();
        if (number.isEmpty()) {
            throw new IllegalArgumentException("Give a student number.");
        }
        return studentRepository.findByStudentNumber(number)
                .orElseThrow(() -> new ResourceNotFoundException("No student has that student number."));
    }

    private EnrollmentResponse mapToResponse(Enrollment enrollment) {
        Student student = enrollment.getStudent();
        Course course = enrollment.getCourse();
        return EnrollmentResponse.builder()
                .enrollmentId(enrollment.getEnrollmentId())
                .studentId(student.getStudentId())
                .studentNumber(student.getStudentNumber())
                .student(student.getFirstName() + " " + student.getLastName())
                .courseId(course.getCourseId())
                .courseCode(course.getCourseCode())
                .course(course.getCourseName())
                .enrollmentDate(enrollment.getEnrollmentDate())
                .status(enrollment.getStatus())
                .build();
    }
}
