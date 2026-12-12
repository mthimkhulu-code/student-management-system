
package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.AssessmentMarkRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.AssessmentMarkResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Assessment;
import com.mthimkhuludevs.studentmanagement.models.AssessmentMark;
import com.mthimkhuludevs.studentmanagement.models.Enrollment;
import com.mthimkhuludevs.studentmanagement.repository.AssessmentMarkRepository;
import com.mthimkhuludevs.studentmanagement.repository.AssessmentRepository;
import com.mthimkhuludevs.studentmanagement.repository.EnrollmentRepository;
import com.mthimkhuludevs.studentmanagement.security.CurrentUser;
import com.mthimkhuludevs.studentmanagement.services.AssessmentMarkService;
import com.mthimkhuludevs.studentmanagement.services.GradeService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class AssessmentMarkServiceImpl implements AssessmentMarkService {

    private final AssessmentMarkRepository assessmentMarkRepository;
    private final AssessmentRepository assessmentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CurrentUser currentUser;
    private final GradeService gradeService;

    @Override
    public AssessmentMarkResponse assignMark(AssessmentMarkRequest request) {

        preventStudentModification();

        Assessment assessment = findAssessment(request.getAssessmentId());
        Enrollment enrollment = findEnrollment(request.getEnrollmentId());

        currentUser.requireTeaches(assessment.getCourse().getCourseId());

        validateEnrollmentCourse(assessment, enrollment);
        validateMark(assessment, request);

        if (assessmentMarkRepository
                .findByAssessmentAssessmentIdAndEnrollmentEnrollmentId(
                        assessment.getAssessmentId(),
                        enrollment.getEnrollmentId()
                ).isPresent()) {
            throw new IllegalArgumentException(
                    "A mark already exists for this student and assessment."
            );
        }

        AssessmentMark assessmentMark = new AssessmentMark();
        assessmentMark.setAssessment(assessment);
        assessmentMark.setEnrollment(enrollment);
        assessmentMark.setMarkObtained(request.getMarkObtained());

        AssessmentMark savedMark = assessmentMarkRepository.save(assessmentMark);

        gradeService.recalculateGrade(enrollment.getEnrollmentId());

        return mapToResponse(savedMark);
    }

    @Override
    public AssessmentMarkResponse updateMark(Long id, AssessmentMarkRequest request) {

        preventStudentModification();

        AssessmentMark assessmentMark = findMark(id);

        currentUser.requireTeaches(
                assessmentMark.getAssessment().getCourse().getCourseId()
        );

        if (!assessmentMark.getAssessment().getAssessmentId()
                .equals(request.getAssessmentId())
                || !assessmentMark.getEnrollment().getEnrollmentId()
                .equals(request.getEnrollmentId())) {
            throw new IllegalArgumentException(
                    "An existing mark cannot be moved to another assessment or enrolment."
            );
        }

        validateMark(assessmentMark.getAssessment(), request);

        assessmentMark.setMarkObtained(request.getMarkObtained());

        AssessmentMark savedMark = assessmentMarkRepository.save(assessmentMark);

        gradeService.recalculateGrade(
                assessmentMark.getEnrollment().getEnrollmentId()
        );

        return mapToResponse(savedMark);
    }

    @Override
    @Transactional(readOnly = true)
    public AssessmentMarkResponse getMark(Long id) {

        AssessmentMark assessmentMark = findMark(id);

        validateViewPermission(assessmentMark);

        return mapToResponse(assessmentMark);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AssessmentMarkResponse> getMarksByAssessment(Long assessmentId) {

        if (currentUser.isStudent()) {
            throw new AccessDeniedException(
                    "Students cannot view all marks for an assessment."
            );
        }

        Assessment assessment = findAssessment(assessmentId);

        currentUser.requireTeaches(assessment.getCourse().getCourseId());

        return assessmentMarkRepository
                .findByAssessmentAssessmentId(assessmentId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AssessmentMarkResponse> getMarksByEnrollment(Long enrollmentId) {

        Enrollment enrollment = findEnrollment(enrollmentId);

        if (currentUser.isStudent()
                && !enrollment.getStudent().getStudentId()
                .equals(currentUser.student().getStudentId())) {
            throw new AccessDeniedException(
                    "Students can only view their own marks."
            );
        }

        currentUser.requireTeaches(enrollment.getCourse().getCourseId());

        return assessmentMarkRepository
                .findByEnrollmentEnrollmentId(enrollmentId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    public void deleteMark(Long id) {

        preventStudentModification();

        AssessmentMark assessmentMark = findMark(id);

        currentUser.requireTeaches(
                assessmentMark.getAssessment().getCourse().getCourseId()
        );

        Long enrollmentId = assessmentMark.getEnrollment().getEnrollmentId();

        assessmentMarkRepository.delete(assessmentMark);

        gradeService.recalculateGrade(enrollmentId);
    }

    private Assessment findAssessment(Long id) {

        return assessmentRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Assessment not found."));
    }

    private Enrollment findEnrollment(Long id) {

        return enrollmentRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Enrollment not found."));
    }

    private AssessmentMark findMark(Long id) {

        return assessmentMarkRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Assessment mark not found."));
    }

    private void preventStudentModification() {

        if (currentUser.isStudent()) {
            throw new AccessDeniedException(
                    "Students cannot modify assessment marks."
            );
        }
    }

    private void validateEnrollmentCourse(
            Assessment assessment,
            Enrollment enrollment) {

        if (!assessment.getCourse().getCourseId()
                .equals(enrollment.getCourse().getCourseId())) {
            throw new IllegalArgumentException(
                    "The student's enrolment does not belong to this assessment's course."
            );
        }
    }

    private void validateMark(
            Assessment assessment,
            AssessmentMarkRequest request) {

        if (request.getMarkObtained().compareTo(assessment.getMaxMark()) > 0) {
            throw new IllegalArgumentException(
                    "The mark obtained cannot exceed the assessment's maximum mark."
            );
        }
    }

    private void validateViewPermission(AssessmentMark assessmentMark) {

        Enrollment enrollment = assessmentMark.getEnrollment();

        if (currentUser.isStudent()
                && !enrollment.getStudent().getStudentId()
                .equals(currentUser.student().getStudentId())) {
            throw new AccessDeniedException(
                    "Students can only view their own marks."
            );
        }

        currentUser.requireTeaches(
                assessmentMark.getAssessment().getCourse().getCourseId()
        );
    }

    private AssessmentMarkResponse mapToResponse(AssessmentMark assessmentMark) {

        return AssessmentMarkResponse.builder()
                .assessmentMarkId(assessmentMark.getAssessmentMarkId())
                .assessmentId(assessmentMark.getAssessment().getAssessmentId())
                .assessmentName(assessmentMark.getAssessment().getName())
                .enrollmentId(assessmentMark.getEnrollment().getEnrollmentId())
                .markObtained(assessmentMark.getMarkObtained())
                .maxMark(assessmentMark.getAssessment().getMaxMark())
                .build();
    }
}
