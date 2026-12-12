package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.CourseRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.CourseResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Course;
import com.mthimkhuludevs.studentmanagement.models.Department;
import com.mthimkhuludevs.studentmanagement.repository.CourseRepository;
import com.mthimkhuludevs.studentmanagement.repository.DepartmentRepository;
import com.mthimkhuludevs.studentmanagement.services.CourseService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

import com.mthimkhuludevs.studentmanagement.repository.EnrollmentRepository;
import com.mthimkhuludevs.studentmanagement.repository.AssessmentRepository;
import com.mthimkhuludevs.studentmanagement.repository.ProgramCourseRepository;
import com.mthimkhuludevs.studentmanagement.repository.LecturerCourseRepository;
import com.mthimkhuludevs.studentmanagement.security.CurrentUser;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
@RequiredArgsConstructor
public class CourseServiceImpl implements CourseService {

    private final CourseRepository courseRepository;
    private final DepartmentRepository departmentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AssessmentRepository assessmentRepository;
    private final ProgramCourseRepository programCourseRepository;
    private final LecturerCourseRepository lecturerCourseRepository;
    private final CurrentUser currentUser;

    @Override
    public CourseResponse createCourse(CourseRequest request) {

        if (courseRepository.existsByCourseCode(request.getCourseCode())) {
            throw new IllegalArgumentException("Course code already exists.");
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));

        Course course = Course.builder()
                .courseCode(request.getCourseCode())
                .courseName(request.getCourseName())
                .description(request.getDescription())
                .credits(request.getCredits())
                .semester(request.getSemester())
                .department(department)
                .build();

        course = courseRepository.save(course);

        return mapToResponse(course);
    }

    @Override
    public CourseResponse updateCourse(Long id, CourseRequest request) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));

        if (courseRepository.existsByCourseCode(request.getCourseCode())
                && !course.getCourseCode().equals(request.getCourseCode())) {
            throw new IllegalArgumentException("Course code already exists.");
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));

        course.setCourseCode(request.getCourseCode());
        course.setCourseName(request.getCourseName());
        course.setDescription(request.getDescription());
        course.setCredits(request.getCredits());
        course.setSemester(request.getSemester());
        course.setDepartment(department);

        course = courseRepository.save(course);

        return mapToResponse(course);
    }

    @Override
    @Transactional(readOnly = true)
    public CourseResponse getCourseById(Long id) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));

        return mapToResponse(course);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseResponse> getAllCourses() {

        return courseRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public void deleteCourse(Long id) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));

        if (enrollmentRepository.existsByCourseCourseId(id)) {
            throw new IllegalArgumentException(
                    "This course has enrolments. Remove them before deleting the course."
            );
        }

        if (!assessmentRepository.findByCourseCourseId(id).isEmpty()) {
            throw new IllegalArgumentException(
                    "This course has assessments. Remove them before deleting the course."
            );
        }

        if (programCourseRepository.existsByCourseCourseId(id)) {
            throw new IllegalArgumentException(
                    "This course is assigned to one or more programs. Remove those assignments before deleting the course."
            );
        }

        if (lecturerCourseRepository.existsByCourseCourseId(id)) {
            throw new IllegalArgumentException(
                    "This course is assigned to one or more lecturers. Remove those assignments before deleting the course."
            );
        }

        courseRepository.delete(course);
    }

    private CourseResponse mapToResponse(Course course) {

        return CourseResponse.builder()
                .courseId(course.getCourseId())
                .courseCode(course.getCourseCode())
                .courseName(course.getCourseName())
                .description(course.getDescription())
                .credits(course.getCredits())
                .semester(course.getSemester())
                .department(course.getDepartment() == null ? null : course.getDepartment().getDepartmentName())
                .departmentId(course.getDepartment() == null ? null : course.getDepartment().getDepartmentId())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseResponse> getMyCourses() {
        if (currentUser.isAdmin()) {
            return getAllCourses();
        }
        if (currentUser.isLecturer()) {
            return courseRepository.findAllById(currentUser.taughtCourseIds())
                    .stream()
                    .map(this::mapToResponse)
                    .collect(Collectors.toList());
        }
        return enrollmentRepository.findByStudentStudentId(currentUser.student().getStudentId())
                .stream()
                .map(enrollment -> mapToResponse(enrollment.getCourse()))
                .collect(Collectors.toList());
    }
}