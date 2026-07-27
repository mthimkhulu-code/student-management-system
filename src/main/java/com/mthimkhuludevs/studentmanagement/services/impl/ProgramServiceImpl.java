package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.requests.ProgramRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.ProgramResponse;
import com.mthimkhuludevs.studentmanagement.exception.ResourceNotFoundException;
import com.mthimkhuludevs.studentmanagement.models.Program;
import com.mthimkhuludevs.studentmanagement.repository.ProgramRepository;
import com.mthimkhuludevs.studentmanagement.services.ProgramService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProgramServiceImpl implements ProgramService {

    private final ProgramRepository programRepository;

    @Override
    public ProgramResponse createProgram(ProgramRequest request) {

        if (programRepository.existsByProgramName(request.getProgramName())) {
            throw new IllegalArgumentException("Program already exists.");
        }

        Program program = Program.builder()
                .programName(request.getProgramName())
                .duration(request.getDuration())
                .build();

        program = programRepository.save(program);

        return mapToResponse(program);
    }

    @Override
    public ProgramResponse updateProgram(Long id, ProgramRequest request) {

        Program program = programRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Program not found."));

        program.setProgramName(request.getProgramName());
        program.setDuration(request.getDuration());

        program = programRepository.save(program);

        return mapToResponse(program);
    }

    @Override
    public ProgramResponse getProgramById(Long id) {

        Program program = programRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Program not found."));

        return mapToResponse(program);
    }

    @Override
    public List<ProgramResponse> getAllPrograms() {

        return programRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public void deleteProgram(Long id) {

        Program program = programRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Program not found."));

        programRepository.delete(program);
    }

    private ProgramResponse mapToResponse(Program program) {

        return ProgramResponse.builder()
                .programId(program.getProgramId())
                .programName(program.getProgramName())
                .duration(program.getDuration())
                .build();
    }
}