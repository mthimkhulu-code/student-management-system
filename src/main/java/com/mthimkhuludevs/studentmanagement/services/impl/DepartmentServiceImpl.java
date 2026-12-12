package com.mthimkhuludevs.studentmanagement.services.impl;


import com.mthimkhuludevs.studentmanagement.dto.requests.DepartmentRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.DepartmentResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Department;
import com.mthimkhuludevs.studentmanagement.repository.DepartmentRepository;
import com.mthimkhuludevs.studentmanagement.services.DepartmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
@RequiredArgsConstructor
public class DepartmentServiceImpl implements DepartmentService {

    private final DepartmentRepository departmentRepository;

    @Override
    public DepartmentResponse createDepartment(DepartmentRequest request) {

        if (departmentRepository.existsByDepartmentName(request.getDepartmentName())) {
            throw new IllegalArgumentException("Department already exists.");
        }

        Department department = Department.builder()
                .departmentName(request.getDepartmentName())
                .build();

        department = departmentRepository.save(department);

        return mapToResponse(department);
    }

    @Override
    public DepartmentResponse updateDepartment(Long id, DepartmentRequest request) {

        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));

        if (departmentRepository.existsByDepartmentName(request.getDepartmentName())
                && !department.getDepartmentName().equals(request.getDepartmentName())) {
            throw new IllegalArgumentException("Department already exists.");
        }

        department.setDepartmentName(request.getDepartmentName());

        department = departmentRepository.save(department);

        return mapToResponse(department);
    }

    @Override
    public DepartmentResponse getDepartmentById(Long id) {

        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));

        return mapToResponse(department);
    }

    @Override
    public List<DepartmentResponse> getAllDepartments() {

        return departmentRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public void deleteDepartment(Long id) {

        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));

        departmentRepository.delete(department);
    }

    private DepartmentResponse mapToResponse(Department department) {

        return DepartmentResponse.builder()
                .departmentId(department.getDepartmentId())
                .departmentName(department.getDepartmentName())
                .build();
    }
}
