package com.mthimkhuludevs.studentmanagement.dto.requests;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CourseRequest {

    @NotBlank
    @Size(max = 20)
    private String courseCode;

    @NotBlank
    @Size(max = 150)
    private String courseName;

    @Size(max = 1000)
    private String description;

    @NotNull
    @Min(1)
    @Max(200)
    private Integer credits;

    @NotNull
    @Min(1)
    @Max(2)
    private Integer semester;

    @NotNull
    private Long departmentId;
}
