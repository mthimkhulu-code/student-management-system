package com.mthimkhuludevs.studentmanagement.dto.requests;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import lombok.Data;

@Data
public class StudentRequest {

    @NotBlank
    @Size(max = 30)
    private String studentNumber;

    @NotBlank
    @Size(max = 80)
    private String firstName;

    @NotBlank
    @Size(max = 80)
    private String lastName;

    @NotBlank
    @Email
    @Size(max = 150)
    private String email;

    @Size(max = 30)
    private String phone;

    @Past
    private LocalDate dateOfBirth;

    @Size(max = 30)
    private String gender;

    @Size(max = 250)
    private String address;

    @NotNull
    @Min(1)
    @Max(10)
    private Integer yearLevel;

    @NotBlank
    @Pattern(regexp = "ACTIVE|SUSPENDED|GRADUATED|WITHDRAWN")
    private String status;

    @NotNull
    private Long programId;
}
