
package com.mthimkhuludevs.studentmanagement.controllers;

import com.mthimkhuludevs.studentmanagement.dto.requests.AssessmentMarkRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.AssessmentMarkResponse;
import com.mthimkhuludevs.studentmanagement.services.AssessmentMarkService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/assessment-marks")
@RequiredArgsConstructor
public class AssessmentMarkController {

    private final AssessmentMarkService assessmentMarkService;

    @PostMapping
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER')")
    public ResponseEntity<AssessmentMarkResponse> assignMark(
            @Valid @RequestBody AssessmentMarkRequest request) {

        return new ResponseEntity<>(
                assessmentMarkService.assignMark(request),
                HttpStatus.CREATED
        );
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER')")
    public ResponseEntity<AssessmentMarkResponse> updateMark(
            @PathVariable Long id,
            @Valid @RequestBody AssessmentMarkRequest request) {

        return ResponseEntity.ok(
                assessmentMarkService.updateMark(id, request)
        );
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER','STUDENT')")
    public ResponseEntity<AssessmentMarkResponse> getMark(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                assessmentMarkService.getMark(id)
        );
    }

    @GetMapping("/assessment/{assessmentId}")
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER')")
    public ResponseEntity<List<AssessmentMarkResponse>> getMarksByAssessment(
            @PathVariable Long assessmentId) {

        return ResponseEntity.ok(
                assessmentMarkService.getMarksByAssessment(assessmentId)
        );
    }

    @GetMapping("/enrollment/{enrollmentId}")
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER','STUDENT')")
    public ResponseEntity<List<AssessmentMarkResponse>> getMarksByEnrollment(
            @PathVariable Long enrollmentId) {

        return ResponseEntity.ok(
                assessmentMarkService.getMarksByEnrollment(enrollmentId)
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<String> deleteMark(@PathVariable Long id) {

        assessmentMarkService.deleteMark(id);

        return ResponseEntity.ok("Assessment mark deleted successfully.");
    }
}
