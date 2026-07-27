package com.mthimkhuludevs.studentmanagement.controllers;

import com.mthimkhuludevs.studentmanagement.dto.requests.LecturerRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.LecturerResponse;
import com.mthimkhuludevs.studentmanagement.services.LecturerService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/lecturers")
@RequiredArgsConstructor
public class LecturerController {

    private final LecturerService lecturerService;

    @PostMapping
    public ResponseEntity<LecturerResponse> createLecturer(
            @Valid @RequestBody LecturerRequest request) {

        return new ResponseEntity<>(
                lecturerService.createLecturer(request),
                HttpStatus.CREATED
        );
    }

    @GetMapping
    public ResponseEntity<List<LecturerResponse>> getAllLecturers() {

        return ResponseEntity.ok(lecturerService.getAllLecturers());
    }

    @GetMapping("/{id}")
    public ResponseEntity<LecturerResponse> getLecturerById(
            @PathVariable Long id) {

        return ResponseEntity.ok(lecturerService.getLecturerById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<LecturerResponse> updateLecturer(
            @PathVariable Long id,
            @Valid @RequestBody LecturerRequest request) {

        return ResponseEntity.ok(
                lecturerService.updateLecturer(id, request)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteLecturer(
            @PathVariable Long id) {

        lecturerService.deleteLecturer(id);

        return ResponseEntity.ok("Lecturer deleted successfully.");
    }
}