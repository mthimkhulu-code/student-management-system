package com.mthimkhuludevs.studentmanagement.dto.requests;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class MatricSubjectResultRequest {
    @NotBlank
    @Size(max = 100)
    private String subjectName;

    @NotNull
    @DecimalMin("0.0")
    @DecimalMax("100.0")
    private Double mark;
}
