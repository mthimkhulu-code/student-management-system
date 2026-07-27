package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class DepartmentResponse {

    private Long departmentId;

    private String departmentName;
}