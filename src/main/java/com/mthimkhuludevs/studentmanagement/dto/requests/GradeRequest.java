package com.mthimkhuludevs.studentmanagement.dto.requests;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class GradeRequest {

    @NotNull
    private Long enrollmentId;

    @NotNull
    @DecimalMin("0")
    @DecimalMax("100")
    private Double assignmentMark;

    @NotNull
    @DecimalMin("0")
    @DecimalMax("100")
    private Double testMark;

    @NotNull
    @DecimalMin("0")
    @DecimalMax("100")
    private Double examMark;
}
