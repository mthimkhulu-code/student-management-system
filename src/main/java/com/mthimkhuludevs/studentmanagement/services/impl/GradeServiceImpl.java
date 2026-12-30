package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.GradeRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.GradeResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Enrollment;
import com.mthimkhuludevs.studentmanagement.models.Grade;
import com.mthimkhuludevs.studentmanagement.repository.EnrollmentRepository;
import com.mthimkhuludevs.studentmanagement.repository.GradeRepository;
import com.mthimkhuludevs.studentmanagement.security.CurrentUser;
import com.mthimkhuludevs.studentmanagement.services.GradeService;
import com.mthimkhuludevs.studentmanagement.repository.AssessmentRepository;
import com.mthimkhuludevs.studentmanagement.repository.AssessmentMarkRepository;
import com.mthimkhuludevs.studentmanagement.models.Assessment;
import com.mthimkhuludevs.studentmanagement.models.AssessmentMark;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.Map;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class GradeServiceImpl implements GradeService {

    private final GradeRepository gradeRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CurrentUser currentUser;
    private final AssessmentRepository assessmentRepository;
    private final AssessmentMarkRepository assessmentMarkRepository;


    @Override
    public GradeResponse recalculateGrade(Long enrollmentId) {

        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found."));

        currentUser.requireTeaches(enrollment.getCourse().getCourseId());

        List<Assessment> assessments = assessmentRepository
                .findByCourseCourseId(enrollment.getCourse().getCourseId());

        if (assessments.isEmpty()) {
            Grade existingGrade = gradeRepository
                    .findByEnrollmentEnrollmentId(enrollmentId)
                    .orElse(null);

            if (existingGrade == null) {
                return null;
            }

            existingGrade.setAssignmentMark(null);
            existingGrade.setTestMark(null);
            existingGrade.setExamMark(null);
            existingGrade.setFinalMark(null);
            existingGrade.setLetterGrade(null);

            return mapToResponse(gradeRepository.save(existingGrade));
        }

        Grade grade = gradeRepository.findByEnrollmentEnrollmentId(enrollmentId)
                .orElseGet(() -> {
                    Grade newGrade = new Grade();
                    newGrade.setEnrollment(enrollment);
                    return newGrade;
                });

        List<AssessmentMark> marks = assessmentMarkRepository
                .findByEnrollmentEnrollmentId(enrollmentId);

        Map<Long, AssessmentMark> marksByAssessment = new HashMap<>();

        for (AssessmentMark mark : marks) {
            marksByAssessment.put(
                    mark.getAssessment().getAssessmentId(),
                    mark
            );
        }

        BigDecimal totalWeight = BigDecimal.ZERO;

        for (Assessment assessment : assessments) {
            totalWeight = totalWeight.add(assessment.getWeight());
        }

        boolean allMarksPresent = assessments.stream()
                .allMatch(assessment ->
                        marksByAssessment.containsKey(assessment.getAssessmentId()));

        // Clear the old fixed-weight grade fields.
        grade.setAssignmentMark(null);
        grade.setTestMark(null);
        grade.setExamMark(null);

        // Do not calculate a final grade until everything is complete.
        if (totalWeight.compareTo(new BigDecimal("100")) != 0 || !allMarksPresent) {
            grade.setFinalMark(null);
            grade.setLetterGrade(null);

            return mapToResponse(gradeRepository.save(grade));
        }

        BigDecimal finalMark = BigDecimal.ZERO;

        for (Assessment assessment : assessments) {

            AssessmentMark assessmentMark = marksByAssessment
                .get(assessment.getAssessmentId());

            BigDecimal contribution = assessmentMark.getMarkObtained()
                .divide(assessment.getMaxMark(), 10, RoundingMode.HALF_UP)
                .multiply(assessment.getWeight());

            finalMark = finalMark.add(contribution);
        }

        finalMark = finalMark.setScale(2, RoundingMode.HALF_UP);

        grade.setFinalMark(finalMark.doubleValue());
        grade.setLetterGrade(letterGrade(finalMark.doubleValue()));

        return mapToResponse(gradeRepository.save(grade));
    }

    @Override
    @Transactional(readOnly = true)
    public GradeResponse getGrade(Long id) {
        Grade grade = findGrade(id);
        Enrollment enrollment = grade.getEnrollment();
        if (currentUser.isStudent()
                && !enrollment.getStudent().getStudentId().equals(currentUser.student().getStudentId())) {
            throw new AccessDeniedException("Students can only view their own grades.");
        }
        currentUser.requireTeaches(enrollment.getCourse().getCourseId());
        return mapToResponse(grade);
    }

    @Override
    @Transactional(readOnly = true)
    public List<GradeResponse> getAllGrades() {
        List<Grade> visible;
        if (currentUser.isStudent()) {
            visible = gradeRepository.findByEnrollmentStudentStudentId(currentUser.student().getStudentId());
        } else if (currentUser.isLecturer()) {
            Set<Long> courses = currentUser.taughtCourseIds();
            visible = courses.isEmpty() ? List.of() : gradeRepository.findByEnrollmentCourseCourseIdIn(courses);
        } else if (currentUser.isAdmin()) {
            visible = gradeRepository.findAll();
        } else {
            throw new AccessDeniedException("You do not have permission to view grades.");
        }
        return visible.stream().map(this::mapToResponse).toList();
    }

    @Override
    public void deleteGrade(Long id) {
        Grade grade = findGrade(id);
        grade.getEnrollment().setGrade(null);
        gradeRepository.delete(grade);
    }

    private Grade findGrade(Long id) {
        return gradeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Grade not found."));
    }

    private String letterGrade(double mark) {
        if (mark >= 75) return "A";
        if (mark >= 70) return "B";
        if (mark >= 60) return "C";
        if (mark >= 50) return "D";
        return "F";
    }

    private GradeResponse mapToResponse(Grade grade) {
        Enrollment enrollment = grade.getEnrollment();
        return GradeResponse.builder()
                .gradeId(grade.getGradeId())
                .enrollmentId(enrollment.getEnrollmentId())
                .courseId(enrollment.getCourse().getCourseId())
                .student(enrollment.getStudent().getFirstName() + " " + enrollment.getStudent().getLastName())
                .course(enrollment.getCourse().getCourseName())
                .assignmentMark(grade.getAssignmentMark())
                .testMark(grade.getTestMark())
                .examMark(grade.getExamMark())
                .finalMark(grade.getFinalMark())
                .letterGrade(grade.getLetterGrade())
                .build();
    }
}
