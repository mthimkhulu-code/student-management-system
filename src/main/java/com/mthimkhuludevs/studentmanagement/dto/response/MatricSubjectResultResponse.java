package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class MatricSubjectResultResponse {
    private String subjectName;
    private Double mark;
}
