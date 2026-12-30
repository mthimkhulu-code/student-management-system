package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.LecturerRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.AccountCredentials;
import com.mthimkhuludevs.studentmanagement.dto.response.LecturerResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Course;
import com.mthimkhuludevs.studentmanagement.models.Department;
import com.mthimkhuludevs.studentmanagement.models.Lecturer;
import com.mthimkhuludevs.studentmanagement.models.LecturerCourse;
import com.mthimkhuludevs.studentmanagement.models.User;
import com.mthimkhuludevs.studentmanagement.repository.CourseRepository;
import com.mthimkhuludevs.studentmanagement.repository.DepartmentRepository;
import com.mthimkhuludevs.studentmanagement.repository.LecturerCourseRepository;
import com.mthimkhuludevs.studentmanagement.repository.LecturerRepository;
import com.mthimkhuludevs.studentmanagement.services.AccountService;
import com.mthimkhuludevs.studentmanagement.services.LecturerService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class LecturerServiceImpl implements LecturerService {

    private final LecturerRepository lecturerRepository;
    private final DepartmentRepository departmentRepository;
    private final CourseRepository courseRepository;
    private final LecturerCourseRepository lecturerCourseRepository;
    private final AccountService accountService;

    @Override
    public LecturerResponse createLecturer(LecturerRequest request) {
        if (lecturerRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already exists.");
        }
        Department department = findDepartment(request.getDepartmentId());
        AccountService.NewAccount account = accountService.create(
                request.getEmail(), request.getEmail(), "LECTURER");

        Lecturer lecturer = new Lecturer();
        lecturer.setUser(account.user());
        apply(lecturer, request, department);

        LecturerResponse response = mapToResponse(lecturerRepository.save(lecturer));
        response.setUsername(account.credentials().username());
        response.setTemporaryPassword(account.credentials().temporaryPassword());
        return response;
    }

    @Override
    public LecturerResponse updateLecturer(Long id, LecturerRequest request) {
        Lecturer lecturer = findLecturer(id);
        Department department = findDepartment(request.getDepartmentId());
        accountService.update(lecturer.getUser(), request.getEmail(), request.getEmail());
        apply(lecturer, request, department);
        return mapToResponse(lecturerRepository.save(lecturer));
    }

    @Override
    @Transactional(readOnly = true)
    public LecturerResponse getLecturerById(Long id) {
        return mapToResponse(findLecturer(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<LecturerResponse> getAllLecturers() {
        return lecturerRepository.findAll().stream().map(this::mapToResponse).toList();
    }

    @Override
    public AccountCredentials resetPassword(Long id) {
        return accountService.resetPassword(findLecturer(id).getUser());
    }

    @Override
    public void deleteLecturer(Long id) {
        Lecturer lecturer = findLecturer(id);
        User user = lecturer.getUser();
        lecturerRepository.delete(lecturer);
        lecturerRepository.flush();
        accountService.delete(user);
    }

    @Override
    public List<Long> getCourseIds(Long lecturerId) {
        findLecturer(lecturerId);
        return lecturerCourseRepository.findByLecturerLecturerId(lecturerId).stream()
                .map(link -> link.getCourse().getCourseId())
                .toList();
    }

    @Override
    public void assignCourse(Long lecturerId, Long courseId) {
        Lecturer lecturer = findLecturer(lecturerId);
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        if (lecturerCourseRepository
                .findByLecturerLecturerIdAndCourseCourseId(lecturerId, courseId).isPresent()) {
            throw new IllegalArgumentException("That course is already assigned.");
        }
        LecturerCourse link = new LecturerCourse();
        link.setLecturer(lecturer);
        link.setCourse(course);
        lecturerCourseRepository.save(link);
    }

    @Override
    public void removeCourse(Long lecturerId, Long courseId) {
        LecturerCourse link = lecturerCourseRepository
                .findByLecturerLecturerIdAndCourseCourseId(lecturerId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found."));
        lecturerCourseRepository.delete(link);
    }

    private Lecturer findLecturer(Long id) {
        return lecturerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lecturer not found."));
    }

    private Department findDepartment(Long id) {
        return departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));
    }

    private void apply(Lecturer lecturer, LecturerRequest request, Department department) {
        lecturer.setFirstName(request.getFirstName());
        lecturer.setLastName(request.getLastName());
        lecturer.setEmail(request.getEmail());
        lecturer.setDepartment(department);
    }

    private LecturerResponse mapToResponse(Lecturer lecturer) {
        Department department = lecturer.getDepartment();
        return LecturerResponse.builder()
                .lecturerId(lecturer.getLecturerId())
                .firstName(lecturer.getFirstName())
                .lastName(lecturer.getLastName())
                .email(lecturer.getEmail())
                .department(department == null ? null : department.getDepartmentName())
                .departmentId(department == null ? null : department.getDepartmentId())
                .build();
    }
}
