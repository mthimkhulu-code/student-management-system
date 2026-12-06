package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CourseResponse {

    private Long courseId;

    private String courseCode;

    private String courseName;

    private String description;

    private Integer credits;

    private Integer semester;

    private String department;

    private Long departmentId;
}
