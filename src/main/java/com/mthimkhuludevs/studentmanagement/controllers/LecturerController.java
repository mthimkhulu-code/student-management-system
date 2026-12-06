package com.mthimkhuludevs.studentmanagement.controllers;

import com.mthimkhuludevs.studentmanagement.dto.response.AccountCredentials;
import com.mthimkhuludevs.studentmanagement.dto.requests.LecturerRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.LecturerResponse;
import com.mthimkhuludevs.studentmanagement.services.LecturerService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/lecturers")
@RequiredArgsConstructor
public class LecturerController {

    private final LecturerService lecturerService;

    @PostMapping
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<LecturerResponse> createLecturer(
            @Valid @RequestBody LecturerRequest request) {

        return new ResponseEntity<>(
                lecturerService.createLecturer(request),
                HttpStatus.CREATED
        );
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<List<LecturerResponse>> getAllLecturers() {

        return ResponseEntity.ok(lecturerService.getAllLecturers());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<LecturerResponse> getLecturerById(
            @PathVariable Long id) {

        return ResponseEntity.ok(lecturerService.getLecturerById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<LecturerResponse> updateLecturer(
            @PathVariable Long id,
            @Valid @RequestBody LecturerRequest request) {

        return ResponseEntity.ok(
                lecturerService.updateLecturer(id, request)
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<String> deleteLecturer(
            @PathVariable Long id) {

        lecturerService.deleteLecturer(id);

        return ResponseEntity.ok("Lecturer deleted successfully.");
    }

    @PreAuthorize("hasAuthority('ADMIN')")
    @PostMapping("/{id}/reset-password")
    public AccountCredentials resetPassword(@PathVariable Long id) {
        return lecturerService.resetPassword(id);
    }

    @PreAuthorize("hasAuthority('ADMIN')")
    @GetMapping("/{id}/courses")
    public List<Long> getCourses(@PathVariable Long id) {
        return lecturerService.getCourseIds(id);
    }

    @PreAuthorize("hasAuthority('ADMIN')")
    @PostMapping("/{id}/courses/{courseId}")
    @ResponseStatus(HttpStatus.CREATED)
    public void assignCourse(@PathVariable Long id, @PathVariable Long courseId) {
        lecturerService.assignCourse(id, courseId);
    }

    @PreAuthorize("hasAuthority('ADMIN')")
    @DeleteMapping("/{id}/courses/{courseId}")
    public void removeCourse(@PathVariable Long id, @PathVariable Long courseId) {
        lecturerService.removeCourse(id, courseId);
    }
}
