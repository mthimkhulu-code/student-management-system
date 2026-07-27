package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.LecturerRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.LecturerResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Department;
import com.mthimkhuludevs.studentmanagement.models.Lecturer;
import com.mthimkhuludevs.studentmanagement.repository.DepartmentRepository;
import com.mthimkhuludevs.studentmanagement.repository.LecturerRepository;
import com.mthimkhuludevs.studentmanagement.services.LecturerService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LecturerServiceImpl implements LecturerService {

    private final LecturerRepository lecturerRepository;
    private final DepartmentRepository departmentRepository;

    @Override
    public LecturerResponse createLecturer(LecturerRequest request) {

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));

        Lecturer lecturer = Lecturer.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .department(department)
                .build();

        lecturer = lecturerRepository.save(lecturer);

        return mapToResponse(lecturer);
    }

    @Override
    public LecturerResponse updateLecturer(Long id, LecturerRequest request) {

        Lecturer lecturer = lecturerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lecturer not found."));

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));

        lecturer.setFirstName(request.getFirstName());
        lecturer.setLastName(request.getLastName());
        lecturer.setEmail(request.getEmail());
        lecturer.setDepartment(department);

        lecturer = lecturerRepository.save(lecturer);

        return mapToResponse(lecturer);
    }

    @Override
    public LecturerResponse getLecturerById(Long id) {

        Lecturer lecturer = lecturerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lecturer not found."));

        return mapToResponse(lecturer);
    }

    @Override
    public List<LecturerResponse> getAllLecturers() {

        return lecturerRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public void deleteLecturer(Long id) {

        Lecturer lecturer = lecturerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lecturer not found."));

        lecturerRepository.delete(lecturer);
    }

    private LecturerResponse mapToResponse(Lecturer lecturer) {

        return LecturerResponse.builder()
                .lecturerId(lecturer.getLecturerId())
                .firstName(lecturer.getFirstName())
                .lastName(lecturer.getLastName())
                .email(lecturer.getEmail())
                .department(lecturer.getDepartment().getDepartmentName())
                .build();
    }
}