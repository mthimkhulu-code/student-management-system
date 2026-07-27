package com.mthimkhuludevs.studentmanagement.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProgramResponse {

    private Long programId;

    private String programName;

    private Integer duration;
}
