package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.StudentRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.AccountCredentials;
import com.mthimkhuludevs.studentmanagement.dto.response.StudentResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Enrollment;
import com.mthimkhuludevs.studentmanagement.models.Program;
import com.mthimkhuludevs.studentmanagement.models.Student;
import com.mthimkhuludevs.studentmanagement.models.User;
import com.mthimkhuludevs.studentmanagement.repository.EnrollmentRepository;
import com.mthimkhuludevs.studentmanagement.repository.ProgramRepository;
import com.mthimkhuludevs.studentmanagement.repository.StudentRepository;
import com.mthimkhuludevs.studentmanagement.security.CurrentUser;
import com.mthimkhuludevs.studentmanagement.services.AccountService;
import com.mthimkhuludevs.studentmanagement.services.StudentNumberGenerator;
import com.mthimkhuludevs.studentmanagement.services.StudentService;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class StudentServiceImpl implements StudentService {

    private final StudentRepository studentRepository;
    private final ProgramRepository programRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AccountService accountService;
    private final StudentNumberGenerator studentNumberGenerator;
    private final CurrentUser currentUser;

    @Override
    public StudentResponse createStudent(StudentRequest request) {
        Program program = findProgram(request.getProgramId());

        // Generate both values on the server; never trust values supplied by the browser.
        String studentNumber = studentNumberGenerator.nextStudentNumber();
        String email = studentNumber + "@gmail.com";

        // Every student needs a login; the student number is the username.
        AccountService.NewAccount account = accountService.create(
                studentNumber, email, "STUDENT");

        Student student = new Student();
        student.setUser(account.user());
        apply(student, request, program);
        student.setStudentNumber(studentNumber);
        student.setEmail(email);

        StudentResponse response = mapToResponse(studentRepository.save(student));
        response.setUsername(account.credentials().username());
        response.setTemporaryPassword(account.credentials().temporaryPassword());
        return response;
    }

    @Override
    public StudentResponse updateStudent(Long id, StudentRequest request) {
        Student student = findStudent(id);
        Program program = findProgram(request.getProgramId());

        String studentNumber = hasText(request.getStudentNumber())
                ? request.getStudentNumber().trim()
                : student.getStudentNumber();
        String email = hasText(request.getEmail())
                ? request.getEmail().trim()
                : student.getEmail();

        accountService.update(student.getUser(), studentNumber, email);
        apply(student, request, program);
        student.setStudentNumber(studentNumber);
        student.setEmail(email);
        return mapToResponse(studentRepository.save(student));
    }

    @Override
    @Transactional(readOnly = true)
    public StudentResponse getStudentById(Long id) {
        if (currentUser.isStudent()) {
            if (!currentUser.student().getStudentId().equals(id)) {
                throw new AccessDeniedException("Students can only view their own record.");
            }
        } else if (currentUser.isLecturer()) {
            Set<Long> courses = currentUser.taughtCourseIds();
            if (courses.isEmpty()
                    || !enrollmentRepository.existsByStudentStudentIdAndCourseCourseIdIn(id, courses)) {
                throw new AccessDeniedException("That student is not in your courses.");
            }
        } else if (!currentUser.isAdmin()) {
            throw new AccessDeniedException("You do not have permission to view student records.");
        }
        return forViewer(mapToResponse(findStudent(id)));
    }

    @Override
    @Transactional(readOnly = true)
    public List<StudentResponse> getAllStudents() {
        return visibleStudents().stream()
                .map(this::mapToResponse)
                .map(this::forViewer)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<StudentResponse> searchStudents(String keyword) {
        String needle = keyword.trim().toLowerCase();
        return getAllStudents().stream()
                .filter(s -> (s.getFirstName() + " " + s.getLastName() + " " + s.getStudentNumber())
                        .toLowerCase()
                        .contains(needle))
                .toList();
    }

    @Override
    public AccountCredentials resetPassword(Long id) {
        return accountService.resetPassword(findStudent(id).getUser());
    }

    @Override
    public void deleteStudent(Long id) {
        Student student = findStudent(id);
        User user = student.getUser();
        studentRepository.delete(student);
        studentRepository.flush();
        accountService.delete(user);
    }

    private List<Student> visibleStudents() {
        if (!currentUser.isLecturer()) {
            return studentRepository.findAll();
        }
        Set<Long> courses = currentUser.taughtCourseIds();
        if (courses.isEmpty()) {
            return List.of();
        }
        return enrollmentRepository.findByCourseCourseIdIn(courses).stream()
                .map(Enrollment::getStudent)
                .distinct()
                .toList();
    }

    /** Lecturers do not need personal details. */
    private StudentResponse forViewer(StudentResponse response) {
        if (currentUser.isLecturer()) {
            response.setPhone(null);
            response.setDateOfBirth(null);
            response.setGender(null);
            response.setAddress(null);
        }
        return response;
    }

    private Student findStudent(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found."));
    }

    private Program findProgram(Long id) {
        return programRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Program not found."));
    }

    private void apply(Student student, StudentRequest request, Program program) {
        student.setFirstName(request.getFirstName());
        student.setLastName(request.getLastName());
        student.setPhone(request.getPhone());
        student.setDateOfBirth(request.getDateOfBirth());
        student.setGender(request.getGender());
        student.setAddress(request.getAddress());
        student.setYearLevel(request.getYearLevel());
        student.setStatus(request.getStatus());
        student.setProgram(program);
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private StudentResponse mapToResponse(Student student) {
        Program program = student.getProgram();
        return StudentResponse.builder()
                .studentId(student.getStudentId())
                .studentNumber(student.getStudentNumber())
                .firstName(student.getFirstName())
                .lastName(student.getLastName())
                .email(student.getEmail())
                .phone(student.getPhone())
                .dateOfBirth(student.getDateOfBirth())
                .gender(student.getGender())
                .address(student.getAddress())
                .program(program == null ? null : program.getProgramName())
                .programId(program == null ? null : program.getProgramId())
                .yearLevel(student.getYearLevel())
                .status(student.getStatus())
                .build();
    }
}
