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

import com.mthimkhuludevs.studentmanagement.models.Course;
import com.mthimkhuludevs.studentmanagement.models.ProgramCourse;
import com.mthimkhuludevs.studentmanagement.repository.CourseRepository;
import com.mthimkhuludevs.studentmanagement.repository.ProgramCourseRepository;
import com.mthimkhuludevs.studentmanagement.repository.StudentRepository;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
@RequiredArgsConstructor
public class ProgramServiceImpl implements ProgramService {

    private final ProgramRepository programRepository;
    private final CourseRepository courseRepository;
    private final ProgramCourseRepository programCourseRepository;
    private final StudentRepository studentRepository;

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

        if (programRepository.existsByProgramName(request.getProgramName())
                && !program.getProgramName().equals(request.getProgramName())) {
            throw new IllegalArgumentException("Program already exists.");
        }

        program.setProgramName(request.getProgramName());
        program.setDuration(request.getDuration());

        program = programRepository.save(program);

        return mapToResponse(program);
    }

    @Override
    @Transactional(readOnly = true)
    public ProgramResponse getProgramById(Long id) {

        Program program = programRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Program not found."));

        return mapToResponse(program);
    }

    @Override
    @Transactional(readOnly = true)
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

        if (studentRepository.existsByProgramProgramId(id)) {
            throw new IllegalArgumentException(
                    "This program has students assigned to it. Reassign them before deleting the program."
            );
        }

        if (programCourseRepository.existsByProgramProgramId(id)) {
            throw new IllegalArgumentException(
                    "This program has courses assigned to it. Remove them before deleting the program."
            );
        }

        programRepository.delete(program);
    }

    private ProgramResponse mapToResponse(Program program) {

        return ProgramResponse.builder()
                .programId(program.getProgramId())
                .programName(program.getProgramName())
                .duration(program.getDuration())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Long> getCourseIds(Long programId) {
        if (!programRepository.existsById(programId)) {
            throw new ResourceNotFoundException("Program not found.");
        }

        return programCourseRepository.findByProgramProgramId(programId).stream()
                .map(link -> link.getCourse().getCourseId())
                .collect(Collectors.toList());
    }

    @Override
    public void addCourse(Long programId, Long courseId) {
        Program program = programRepository.findById(programId)
                .orElseThrow(() -> new ResourceNotFoundException("Program not found."));
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        if (programCourseRepository
                .findByProgramProgramIdAndCourseCourseId(programId, courseId).isPresent()) {
            throw new IllegalArgumentException("That course is already in the programme.");
        }
        ProgramCourse link = new ProgramCourse();
        link.setProgram(program);
        link.setCourse(course);
        programCourseRepository.save(link);
    }

    @Override
    public void removeCourse(Long programId, Long courseId) {
        ProgramCourse link = programCourseRepository
                .findByProgramProgramIdAndCourseCourseId(programId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found."));
        programCourseRepository.delete(link);
    }
}