package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.MatricSubjectResultRequest;
import com.mthimkhuludevs.studentmanagement.dto.requests.StudentApplicationRequest;
import com.mthimkhuludevs.studentmanagement.dto.requests.StudentRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.MatricSubjectResultResponse;
import com.mthimkhuludevs.studentmanagement.dto.response.StudentApplicationResponse;
import com.mthimkhuludevs.studentmanagement.dto.response.StudentResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Program;
import com.mthimkhuludevs.studentmanagement.models.StudentApplication;
import com.mthimkhuludevs.studentmanagement.models.StudentApplicationSubject;
import com.mthimkhuludevs.studentmanagement.repository.ProgramRepository;
import com.mthimkhuludevs.studentmanagement.repository.StudentApplicationRepository;
import com.mthimkhuludevs.studentmanagement.services.StudentApplicationService;
import com.mthimkhuludevs.studentmanagement.services.StudentService;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class StudentApplicationServiceImpl implements StudentApplicationService {

    private final StudentApplicationRepository applicationRepository;
    private final ProgramRepository programRepository;
    private final StudentService studentService;
    private final ApplicationEmailService applicationEmailService;

    @Override
    public StudentApplicationResponse submit(StudentApplicationRequest request) {
        Program program = programRepository.findById(request.getProgramId())
                .orElseThrow(() -> new ResourceNotFoundException("Selected programme was not found."));
        String email = request.getEmail().trim().toLowerCase();

        if (applicationRepository.existsByEmailIgnoreCaseAndStatus(email, "PENDING")) {
            throw new IllegalArgumentException("An application with this email is already awaiting review.");
        }

        StudentApplication app = new StudentApplication();
        app.setReferenceNumber(UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        app.setFirstName(request.getFirstName().trim());
        app.setLastName(request.getLastName().trim());
        app.setEmail(email);
        app.setPhone(request.getPhone());
        app.setDateOfBirth(request.getDateOfBirth());
        app.setGender(request.getGender());
        app.setAddress(request.getAddress());
        app.setProgram(program);
        app.setIntendedYearLevel(request.getIntendedYearLevel());
        app.setPersonalStatement(request.getPersonalStatement());
        app.setStatus("PENDING");
        app.setSubmittedAt(LocalDateTime.now());

        for (MatricSubjectResultRequest result : request.getMatricResults()) {
            StudentApplicationSubject subject = new StudentApplicationSubject();
            subject.setApplication(app);
            subject.setSubjectName(result.getSubjectName().trim());
            subject.setMark(result.getMark());
            app.getMatricResults().add(subject);
        }

        return map(applicationRepository.save(app));
    }

    @Override
    @Transactional(readOnly = true)
    public List<StudentApplicationResponse> getAll() {
        return applicationRepository.findAllByOrderBySubmittedAtDesc().stream().map(this::map).toList();
    }

    @Override
    public StudentApplicationResponse admit(Long id) {
        StudentApplication app = findForUpdate(id);
        if (!"PENDING".equals(app.getStatus())) {
            throw new IllegalArgumentException("Only pending applications can be admitted.");
        }

        StudentRequest req = new StudentRequest();
        req.setFirstName(app.getFirstName());
        req.setLastName(app.getLastName());
        req.setPhone(app.getPhone());
        req.setDateOfBirth(app.getDateOfBirth());
        req.setGender(app.getGender());
        req.setAddress(app.getAddress());
        req.setYearLevel(app.getIntendedYearLevel());
        req.setStatus("ACTIVE");
        req.setProgramId(app.getProgram().getProgramId());

        StudentResponse student = studentService.createStudent(req);
        applicationEmailService.sendAdmissionEmail(app, student);

        app.setStatus("ADMITTED");
        app.setReviewedAt(LocalDateTime.now());
        StudentApplicationResponse response = map(applicationRepository.save(app));
        response.setStudentNumber(student.getStudentNumber());
        response.setUsername(student.getUsername());
        response.setTemporaryPassword(student.getTemporaryPassword());
        return response;
    }

    @Override
    public StudentApplicationResponse reject(Long id, String reason) {
        StudentApplication app = findForUpdate(id);
        if (!"PENDING".equals(app.getStatus())) {
            throw new IllegalArgumentException("Only pending applications can be rejected.");
        }
        if (reason == null || reason.isBlank()) {
            throw new IllegalArgumentException("Please provide a reason for rejecting this application.");
        }

        String rejectionReason = reason.trim();
        applicationEmailService.sendRejectionEmail(app, rejectionReason);
        app.setStatus("REJECTED");
        app.setRejectionReason(rejectionReason);
        app.setReviewedAt(LocalDateTime.now());
        return map(applicationRepository.save(app));
    }

    private StudentApplication findForUpdate(Long id) {
        return applicationRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
    }

    private StudentApplicationResponse map(StudentApplication a) {
        List<MatricSubjectResultResponse> results = a.getMatricResults().stream()
                .map(result -> MatricSubjectResultResponse.builder()
                        .subjectName(result.getSubjectName())
                        .mark(result.getMark())
                        .build())
                .toList();

        return StudentApplicationResponse.builder()
                .applicationId(a.getApplicationId())
                .referenceNumber(a.getReferenceNumber())
                .firstName(a.getFirstName())
                .lastName(a.getLastName())
                .email(a.getEmail())
                .phone(a.getPhone())
                .dateOfBirth(a.getDateOfBirth())
                .gender(a.getGender())
                .address(a.getAddress())
                .programId(a.getProgram().getProgramId())
                .program(a.getProgram().getProgramName())
                .intendedYearLevel(a.getIntendedYearLevel())
                .personalStatement(a.getPersonalStatement())
                .matricResults(results)
                .status(a.getStatus())
                .submittedAt(a.getSubmittedAt())
                .reviewedAt(a.getReviewedAt())
                .rejectionReason(a.getRejectionReason())
                .build();
    }
}
