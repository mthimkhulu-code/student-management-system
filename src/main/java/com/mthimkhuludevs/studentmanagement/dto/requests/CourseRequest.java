package com.mthimkhuludevs.studentmanagement.dto.requests;

import lombok.Data;

@Data
public class CourseRequest {

    private String courseCode;

    private String courseName;

    private String description;

    private Integer credits;

    private Integer semester;

    private Long departmentId;
}
