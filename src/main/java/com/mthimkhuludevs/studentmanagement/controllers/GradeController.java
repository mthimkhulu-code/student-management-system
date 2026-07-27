package com.mthimkhuludevs.studentmanagement.controllers;

import com.mthimkhuludevs.studentmanagement.dto.requests.GradeRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.GradeResponse;
import com.mthimkhuludevs.studentmanagement.services.GradeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/grades")
@RequiredArgsConstructor
public class GradeController {

    private final GradeService gradeService;

    @PostMapping
    public ResponseEntity<GradeResponse> assignGrade(
            @Valid @RequestBody GradeRequest request) {

        return new ResponseEntity<>(
                gradeService.assignGrade(request),
                HttpStatus.CREATED
        );
    }

    @PutMapping("/{id}")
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
    public ResponseEntity<String> deleteGrade(
            @PathVariable Long id) {

        gradeService.deleteGrade(id);

        return ResponseEntity.ok("Grade deleted successfully.");
    }
}