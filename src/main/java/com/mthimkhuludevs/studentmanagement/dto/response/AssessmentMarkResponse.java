
package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.*;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssessmentMarkResponse {

    private Long assessmentMarkId;

    private Long assessmentId;

    private String assessmentName;

    private Long enrollmentId;

    private BigDecimal markObtained;

    private BigDecimal maxMark;
}
