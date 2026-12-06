package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class GradeResponse {

    private Long gradeId;

    private Double assignmentMark;

    private Double testMark;

    private Double examMark;

    private Double finalMark;

    private String letterGrade;

    private Long enrollmentId;
    private Long courseId;
    private String student;
    private String course;
}
