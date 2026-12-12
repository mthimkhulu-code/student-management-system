package com.mthimkhuludevs.studentmanagement.controllers;

import com.mthimkhuludevs.studentmanagement.dto.response.AccountCredentials;
import com.mthimkhuludevs.studentmanagement.dto.requests.StudentRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.StudentResponse;
import com.mthimkhuludevs.studentmanagement.services.StudentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/students")
@RequiredArgsConstructor
public class StudentController {

    private final StudentService studentService;

    @PostMapping
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<StudentResponse> createStudent(
            @Valid @RequestBody StudentRequest request) {

        return new ResponseEntity<>(
                studentService.createStudent(request),
                HttpStatus.CREATED
        );
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER')")
    public ResponseEntity<List<StudentResponse>> getAllStudents(
            @RequestParam(required = false) String search) {

        return ResponseEntity.ok(search == null || search.isBlank()
            ? studentService.getAllStudents()
            : studentService.searchStudents(search));

            //

        }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ADMIN','LECTURER','STUDENT')")
    public ResponseEntity<StudentResponse> getStudentById(
            @PathVariable Long id) {

        return ResponseEntity.ok(studentService.getStudentById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<StudentResponse> updateStudent(
            @PathVariable Long id,
            @Valid @RequestBody StudentRequest request) {

        return ResponseEntity.ok(
                studentService.updateStudent(id, request)
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<String> deleteStudent(
            @PathVariable Long id) {

        studentService.deleteStudent(id);

        return ResponseEntity.ok("Student deleted successfully.");
    }

    @PreAuthorize("hasAuthority('ADMIN')")
    @PostMapping("/{id}/reset-password")
    public AccountCredentials resetPassword(@PathVariable Long id) {
        return studentService.resetPassword(id);
    }
}
