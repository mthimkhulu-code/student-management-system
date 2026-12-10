
package com.mthimkhuludevs.studentmanagement.dto.requests;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class AssessmentRequest {

    @NotNull
    private Long courseId;

    @NotBlank
    @Size(max = 100)
    private String name;

    @NotNull
    @DecimalMin("0.01")
    @DecimalMax("100.00")
    private BigDecimal weight;

    @NotNull
    @DecimalMin("0.01")
    private BigDecimal maxMark;

    private LocalDate dueDate;
}
