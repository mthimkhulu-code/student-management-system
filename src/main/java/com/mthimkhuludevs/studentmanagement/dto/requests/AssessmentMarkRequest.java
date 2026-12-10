
package com.mthimkhuludevs.studentmanagement.dto.requests;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class AssessmentMarkRequest {

    @NotNull
    private Long assessmentId;

    @NotNull
    private Long enrollmentId;

    @NotNull
    @DecimalMin("0.00")
    private BigDecimal markObtained;
}
