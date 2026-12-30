package com.mthimkhuludevs.studentmanagement.dto.requests;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import lombok.Data;

@Data
public class StudentApplicationRequest {
    @NotBlank @Size(max = 80) private String firstName;
    @NotBlank @Size(max = 80) private String lastName;
    @NotBlank @Email @Size(max = 150) private String email;
    @Size(max = 30) private String phone;
    @Past private LocalDate dateOfBirth;
    @Size(max = 30) private String gender;
    @Size(max = 250) private String address;
    @NotNull private Long programId;
    @NotNull @Min(1) @Max(10) private Integer intendedYearLevel;
    @Size(max = 2000) private String personalStatement;

    @NotEmpty(message = "Please add at least one matric subject and mark.")
    @Size(max = 20, message = "You can add up to 20 matric subjects.")
    @Valid
    private List<MatricSubjectResultRequest> matricResults;
}
