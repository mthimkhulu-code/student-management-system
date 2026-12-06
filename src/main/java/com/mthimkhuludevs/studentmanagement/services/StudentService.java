package com.mthimkhuludevs.studentmanagement.services;

import com.mthimkhuludevs.studentmanagement.dto.response.AccountCredentials;

import com.mthimkhuludevs.studentmanagement.dto.requests.StudentRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.StudentResponse;

import java.util.List;

public interface StudentService {

    StudentResponse createStudent(StudentRequest request);

    StudentResponse updateStudent(Long id, StudentRequest request);

    StudentResponse getStudentById(Long id);

    List<StudentResponse> getAllStudents();

    void deleteStudent(Long id);

    List<StudentResponse> searchStudents(String keyword);

    AccountCredentials resetPassword(Long id);
}
