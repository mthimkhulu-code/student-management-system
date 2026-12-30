package com.mthimkhuludevs.studentmanagement.services;
import com.mthimkhuludevs.studentmanagement.dto.requests.StudentApplicationRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.StudentApplicationResponse;
import java.util.List;
public interface StudentApplicationService {
 StudentApplicationResponse submit(StudentApplicationRequest request);
 List<StudentApplicationResponse> getAll();
 StudentApplicationResponse admit(Long applicationId);
 StudentApplicationResponse reject(Long applicationId,String reason);
}