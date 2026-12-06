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

    @Override
    public GradeResponse assignGrade(GradeRequest request) {
        Enrollment enrollment = enrollmentRepository.findById(request.getEnrollmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found."));
        currentUser.requireTeaches(enrollment.getCourse().getCourseId());
        if (gradeRepository.existsByEnrollmentEnrollmentId(enrollment.getEnrollmentId())) {
            throw new IllegalArgumentException("This enrolment already has a grade. Edit it instead.");
        }
        Grade grade = new Grade();
        grade.setEnrollment(enrollment);
        applyMarks(grade, request);
        return mapToResponse(gradeRepository.save(grade));
    }

    @Override
    public GradeResponse updateGrade(Long id, GradeRequest request) {
        Grade grade = findGrade(id);
        currentUser.requireTeaches(grade.getEnrollment().getCourse().getCourseId());
        // The enrolment of an existing grade never changes.
        applyMarks(grade, request);
        return mapToResponse(gradeRepository.save(grade));
    }

    @Override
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
    public List<GradeResponse> getAllGrades() {
        List<Grade> visible;
        if (currentUser.isStudent()) {
            visible = gradeRepository.findByEnrollmentStudentStudentId(currentUser.student().getStudentId());
        } else if (currentUser.isLecturer()) {
            Set<Long> courses = currentUser.taughtCourseIds();
            visible = courses.isEmpty() ? List.of() : gradeRepository.findByEnrollmentCourseCourseIdIn(courses);
        } else {
            visible = gradeRepository.findAll();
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

    private void applyMarks(Grade grade, GradeRequest request) {
        double finalMark = request.getAssignmentMark() * 0.30
                + request.getTestMark() * 0.30
                + request.getExamMark() * 0.40;
        finalMark = Math.round(finalMark * 100) / 100.0;

        grade.setAssignmentMark(request.getAssignmentMark());
        grade.setTestMark(request.getTestMark());
        grade.setExamMark(request.getExamMark());
        grade.setFinalMark(finalMark);
        grade.setLetterGrade(letterGrade(finalMark));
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
