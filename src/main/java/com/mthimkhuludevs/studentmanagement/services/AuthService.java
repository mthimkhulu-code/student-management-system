package com.mthimkhuludevs.studentmanagement.services;

import com.mthimkhuludevs.studentmanagement.dto.response.ProfileResponse;
import com.mthimkhuludevs.studentmanagement.dto.requests.ChangePasswordRequest;
import com.mthimkhuludevs.studentmanagement.dto.requests.LoginRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.LoginResponse;

public interface AuthService {

    LoginResponse login(LoginRequest request, String clientIp);

    LoginResponse changePassword(ChangePasswordRequest request);

    ProfileResponse profile();
}
