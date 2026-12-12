package com.mthimkhuludevs.studentmanagement.controllers;

import java.util.List;
import com.mthimkhuludevs.studentmanagement.dto.response.GradeResponse;
import com.mthimkhuludevs.studentmanagement.services.GradeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/grades")
@RequiredArgsConstructor
public class GradeController {

    private final GradeService gradeService;

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER','STUDENT')")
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
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER','STUDENT')")
    public List<GradeResponse> getAllGrades() {
        return gradeService.getAllGrades();
    }
}
