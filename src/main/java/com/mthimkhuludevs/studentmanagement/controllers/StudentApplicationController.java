package com.mthimkhuludevs.studentmanagement.controllers;
import com.mthimkhuludevs.studentmanagement.dto.requests.StudentApplicationRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.StudentApplicationResponse;
import com.mthimkhuludevs.studentmanagement.services.StudentApplicationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.List;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/applications") @RequiredArgsConstructor
public class StudentApplicationController {
 private final StudentApplicationService applicationService;
 @PostMapping @ResponseStatus(HttpStatus.CREATED)
 public StudentApplicationResponse submit(@Valid @RequestBody StudentApplicationRequest request){return applicationService.submit(request);}
 @GetMapping @PreAuthorize("hasAuthority('ADMIN')")
 public List<StudentApplicationResponse> getAll(){return applicationService.getAll();}
 @PostMapping("/{id}/admit") @PreAuthorize("hasAuthority('ADMIN')")
 public StudentApplicationResponse admit(@PathVariable Long id){return applicationService.admit(id);}
 @PostMapping("/{id}/reject") @PreAuthorize("hasAuthority('ADMIN')")
 public StudentApplicationResponse reject(@PathVariable Long id,@Valid @RequestBody RejectRequest request){return applicationService.reject(id,request.getReason());}
 @Data public static class RejectRequest{@NotBlank private String reason;}
}