package com.mthimkhuludevs.studentmanagement.dto.requests;

import lombok.Data;

@Data
public class GradeRequest {

    private Long enrollmentId;

    private Double assignmentMark;

    private Double testMark;

    private Double examMark;
}
