package com.mthimkhuludevs.studentmanagement.controllers;

import java.util.List;
import com.mthimkhuludevs.studentmanagement.dto.requests.GradeRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.GradeResponse;
import com.mthimkhuludevs.studentmanagement.services.GradeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/grades")
@RequiredArgsConstructor
public class GradeController {

    private final GradeService gradeService;

    @PostMapping
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER')")
    public ResponseEntity<GradeResponse> assignGrade(
            @Valid @RequestBody GradeRequest request) {

        return new ResponseEntity<>(
                gradeService.assignGrade(request),
                HttpStatus.CREATED
        );
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER')")
    public ResponseEntity<GradeResponse> updateGrade(
            @PathVariable Long id,
            @Valid @RequestBody GradeRequest request) {

        return ResponseEntity.ok(
                gradeService.updateGrade(id, request)
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<GradeResponse> getGrade(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                gradeService.getGrade(id)
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<String> deleteGrade(
            @PathVariable Long id) {

        gradeService.deleteGrade(id);

        return ResponseEntity.ok("Grade deleted successfully.");
    }

    @GetMapping
    public List<GradeResponse> getAllGrades() {
        return gradeService.getAllGrades();
    }
}
