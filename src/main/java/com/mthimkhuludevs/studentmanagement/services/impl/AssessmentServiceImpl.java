package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.AssessmentRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.AssessmentResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Assessment;
import com.mthimkhuludevs.studentmanagement.models.Course;
import com.mthimkhuludevs.studentmanagement.models.Enrollment;
import com.mthimkhuludevs.studentmanagement.repository.AssessmentRepository;
import com.mthimkhuludevs.studentmanagement.repository.AssessmentMarkRepository;
import com.mthimkhuludevs.studentmanagement.repository.CourseRepository;
import com.mthimkhuludevs.studentmanagement.security.CurrentUser;
import com.mthimkhuludevs.studentmanagement.services.AssessmentService;
import org.springframework.security.access.AccessDeniedException;
import com.mthimkhuludevs.studentmanagement.repository.EnrollmentRepository;
import com.mthimkhuludevs.studentmanagement.services.GradeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class AssessmentServiceImpl implements AssessmentService {

    private final AssessmentRepository assessmentRepository;
    private final AssessmentMarkRepository assessmentMarkRepository;
    private final CourseRepository courseRepository;
    private final CurrentUser currentUser;
    private final EnrollmentRepository enrollmentRepository;
    private final GradeService gradeService;

    @Override
    public AssessmentResponse createAssessment(AssessmentRequest request) {
        preventStudentModification();

        Course course = courseRepository.findByIdForUpdate(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));

        currentUser.requireTeaches(course.getCourseId());

        validateTotalWeight(course.getCourseId(), request.getWeight(), null);

        Assessment assessment = new Assessment();
        assessment.setCourse(course);
        applyRequest(assessment, request);

        Assessment savedAssessment = assessmentRepository.save(assessment);

        for (Enrollment enrollment : enrollmentRepository.findByCourseCourseId(course.getCourseId())) {
            gradeService.recalculateGrade(enrollment.getEnrollmentId());
        }

        return mapToResponse(savedAssessment);
    }

    @Override
    public AssessmentResponse updateAssessment(Long id, AssessmentRequest request) {
        preventStudentModification();

        Assessment assessment = assessmentRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assessment not found."));

        Long existingCourseId = assessment.getCourse().getCourseId();
        courseRepository.findByIdForUpdate(existingCourseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));

        currentUser.requireTeaches(existingCourseId);

        if (!existingCourseId.equals(request.getCourseId())) {
            throw new IllegalArgumentException(
                    "An assessment cannot be moved to another course."
            );
        }

        validateTotalWeight(existingCourseId, request.getWeight(), id);
        validateExistingMarks(id, request.getMaxMark());

        applyRequest(assessment, request);

        Assessment savedAssessment = assessmentRepository.save(assessment);

        for (Enrollment enrollment : enrollmentRepository.findByCourseCourseId(existingCourseId)) {
            gradeService.recalculateGrade(enrollment.getEnrollmentId());
        }

        return mapToResponse(savedAssessment);
    }

    @Override
    @Transactional(readOnly = true)
    public AssessmentResponse getAssessment(Long id) {

        Assessment assessment = findAssessment(id);

        currentUser.requireTeaches(assessment.getCourse().getCourseId());

        currentUser.requireEnrolled(assessment.getCourse().getCourseId());

        return mapToResponse(assessment);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AssessmentResponse> getAssessmentsByCourse(Long courseId) {

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));

        currentUser.requireTeaches(courseId);

        currentUser.requireEnrolled(courseId);

        return assessmentRepository.findByCourseCourseId(courseId)
            .stream()
            .map(this::mapToResponse)
            .toList();
    }

    @Override
    public void deleteAssessment(Long id) {
        preventStudentModification();

        Assessment assessment = assessmentRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assessment not found."));

        Long courseId = assessment.getCourse().getCourseId();
        courseRepository.findByIdForUpdate(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));

        currentUser.requireTeaches(courseId);

        assessmentRepository.delete(assessment);

        for (Enrollment enrollment : enrollmentRepository.findByCourseCourseId(courseId)) {
            gradeService.recalculateGrade(enrollment.getEnrollmentId());
        }
    }

    private Assessment findAssessment(Long id) {

        return assessmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assessment not found."));
    }

    private void validateTotalWeight(Long courseId, BigDecimal newWeight, Long excludedId) {

        BigDecimal existingWeight = assessmentRepository
            .findByCourseCourseId(courseId)
            .stream()
            .filter(assessment -> !assessment.getAssessmentId().equals(excludedId))
            .map(Assessment::getWeight)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalWeight = existingWeight.add(newWeight);

        if (totalWeight.compareTo(new BigDecimal("100.00")) > 0) {
            throw new IllegalArgumentException(
                    "The total assessment weight for a course cannot exceed 100%."
            );
        }
    }

    private void validateExistingMarks(Long assessmentId, BigDecimal newMaxMark) {
        boolean invalidExistingMark = assessmentMarkRepository
                .findByAssessmentAssessmentId(assessmentId)
                .stream()
                .anyMatch(mark -> mark.getMarkObtained().compareTo(newMaxMark) > 0);

        if (invalidExistingMark) {
            throw new IllegalArgumentException(
                    "The maximum mark cannot be lower than marks already awarded."
            );
        }
    }

    private void applyRequest(Assessment assessment, AssessmentRequest request) {

        assessment.setName(request.getName());
        assessment.setWeight(request.getWeight());
        assessment.setMaxMark(request.getMaxMark());
        assessment.setDueDate(request.getDueDate());
    }

    private AssessmentResponse mapToResponse(Assessment assessment) {

        return AssessmentResponse.builder()
            .assessmentId(assessment.getAssessmentId())
            .courseId(assessment.getCourse().getCourseId())
            .courseName(assessment.getCourse().getCourseName())
            .name(assessment.getName())
            .weight(assessment.getWeight())
            .maxMark(assessment.getMaxMark())
            .dueDate(assessment.getDueDate())
            .build();
    }

    private void preventStudentModification() {
        if (currentUser.isStudent()) {
            throw new AccessDeniedException(
                    "Students cannot modify assessments."
            );
        }
    }
}
