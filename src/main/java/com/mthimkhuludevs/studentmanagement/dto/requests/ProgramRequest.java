package com.mthimkhuludevs.studentmanagement.dto.requests;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ProgramRequest {

    @NotBlank
    @Size(max = 150)
    private String programName;

    @NotNull
    @Min(1)
    @Max(10)
    private Integer duration;
}
