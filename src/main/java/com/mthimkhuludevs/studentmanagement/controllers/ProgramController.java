package com.mthimkhuludevs.studentmanagement.controllers;

import com.mthimkhuludevs.studentmanagement.dto.requests.ProgramRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.ProgramResponse;
import com.mthimkhuludevs.studentmanagement.services.ProgramService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/programs")
@RequiredArgsConstructor
public class ProgramController {

    private final ProgramService programService;

    @PostMapping
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<ProgramResponse> createProgram(
            @Valid @RequestBody ProgramRequest request) {

        return new ResponseEntity<>(
                programService.createProgram(request),
                HttpStatus.CREATED
        );
    }

    @GetMapping
    public ResponseEntity<List<ProgramResponse>> getAllPrograms() {

        return ResponseEntity.ok(programService.getAllPrograms());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProgramResponse> getProgramById(
            @PathVariable Long id) {

        return ResponseEntity.ok(programService.getProgramById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<ProgramResponse> updateProgram(
            @PathVariable Long id,
            @Valid @RequestBody ProgramRequest request) {

        return ResponseEntity.ok(
                programService.updateProgram(id, request)
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<String> deleteProgram(
            @PathVariable Long id) {

        programService.deleteProgram(id);

        return ResponseEntity.ok("Program deleted successfully.");
    }

    @PreAuthorize("hasAuthority('ADMIN')")
    @GetMapping("/{id}/courses")
    public List<Long> getCourses(@PathVariable Long id) {
        return programService.getCourseIds(id);
    }

    @PreAuthorize("hasAuthority('ADMIN')")
    @PostMapping("/{id}/courses/{courseId}")
    @ResponseStatus(HttpStatus.CREATED)
    public void addCourse(@PathVariable Long id, @PathVariable Long courseId) {
        programService.addCourse(id, courseId);
    }

    @PreAuthorize("hasAuthority('ADMIN')")
    @DeleteMapping("/{id}/courses/{courseId}")
    public void removeCourse(@PathVariable Long id, @PathVariable Long courseId) {
        programService.removeCourse(id, courseId);
    }
}
