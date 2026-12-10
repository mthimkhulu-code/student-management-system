
package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
public class AssessmentResponse {

    private Long assessmentId;

    private Long courseId;

    private String courseName;

    private String name;

    private BigDecimal weight;

    private BigDecimal maxMark;

    private LocalDate dueDate;
}
