package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.GradeRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.GradeResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Enrollment;
import com.mthimkhuludevs.studentmanagement.models.Grade;
import com.mthimkhuludevs.studentmanagement.repository.EnrollmentRepository;
import com.mthimkhuludevs.studentmanagement.repository.GradeRepository;
import com.mthimkhuludevs.studentmanagement.services.GradeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class GradeServiceImpl implements GradeService {

    private final GradeRepository gradeRepository;
    private final EnrollmentRepository enrollmentRepository;

    @Override
    public GradeResponse assignGrade(GradeRequest request) {

        Enrollment enrollment = enrollmentRepository.findById(request.getEnrollmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found."));

        Grade grade = Grade.builder()
                .enrollment(enrollment)
                .assignmentMark(request.getAssignmentMark())
                .testMark(request.getTestMark())
                .examMark(request.getExamMark())
                .finalMark(calculateFinalMark(
                        request.getAssignmentMark(),
                        request.getTestMark(),
                        request.getExamMark()))
                .letterGrade(calculateLetterGrade(
                        calculateFinalMark(
                                request.getAssignmentMark(),
                                request.getTestMark(),
                                request.getExamMark())))
                .build();

        grade = gradeRepository.save(grade);

        return mapToResponse(grade);
    }

    @Override
    public GradeResponse updateGrade(Long id, GradeRequest request) {

        Grade grade = gradeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Grade not found."));

        grade.setAssignmentMark(request.getAssignmentMark());
        grade.setTestMark(request.getTestMark());
        grade.setExamMark(request.getExamMark());

        double finalMark = calculateFinalMark(
                request.getAssignmentMark(),
                request.getTestMark(),
                request.getExamMark());

        grade.setFinalMark(finalMark);
        grade.setLetterGrade(calculateLetterGrade(finalMark));

        grade = gradeRepository.save(grade);

        return mapToResponse(grade);
    }

    @Override
    public GradeResponse getGrade(Long id) {

        Grade grade = gradeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Grade not found."));

        return mapToResponse(grade);
    }

    @Override
    public void deleteGrade(Long id) {

        Grade grade = gradeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Grade not found."));

        gradeRepository.delete(grade);
    }

    private GradeResponse mapToResponse(Grade grade) {

        return GradeResponse.builder()
                .gradeId(grade.getGradeId())
                .assignmentMark(grade.getAssignmentMark())
                .testMark(grade.getTestMark())
                .examMark(grade.getExamMark())
                .finalMark(grade.getFinalMark())
                .letterGrade(grade.getLetterGrade())
                .build();
    }

    private double calculateFinalMark(Double assignment,
                                      Double test,
                                      Double exam) {

        return (assignment * 0.30)
                + (test * 0.30)
                + (exam * 0.40);
    }

    private String calculateLetterGrade(double mark) {

        if (mark >= 75) return "A";
        if (mark >= 70) return "B";
        if (mark >= 60) return "C";
        if (mark >= 50) return "D";

        return "F";
    }
}