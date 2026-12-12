
package com.mthimkhuludevs.studentmanagement.controllers;

import com.mthimkhuludevs.studentmanagement.dto.requests.AssessmentRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.AssessmentResponse;
import com.mthimkhuludevs.studentmanagement.services.AssessmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/assessments")
@RequiredArgsConstructor
public class AssessmentController {

    private final AssessmentService assessmentService;

    @PostMapping
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER')")
    public ResponseEntity<AssessmentResponse> createAssessment(
            @Valid @RequestBody AssessmentRequest request) {

        return new ResponseEntity<>(
                assessmentService.createAssessment(request),
                HttpStatus.CREATED
        );
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER')")
    public ResponseEntity<AssessmentResponse> updateAssessment(
            @PathVariable Long id,
            @Valid @RequestBody AssessmentRequest request) {

        return ResponseEntity.ok(
                assessmentService.updateAssessment(id, request)
        );
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER','STUDENT')")
    public ResponseEntity<AssessmentResponse> getAssessment(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                assessmentService.getAssessment(id)
        );
    }

    @GetMapping("/course/{courseId}")
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER','STUDENT')")
    public ResponseEntity<List<AssessmentResponse>> getAssessmentsByCourse(
            @PathVariable Long courseId) {

        return ResponseEntity.ok(
                assessmentService.getAssessmentsByCourse(courseId)
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<String> deleteAssessment(
            @PathVariable Long id) {

        assessmentService.deleteAssessment(id);

        return ResponseEntity.ok("Assessment deleted successfully.");
    }
}
