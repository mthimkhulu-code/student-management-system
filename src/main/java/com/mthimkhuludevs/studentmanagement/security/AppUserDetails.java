package com.mthimkhuludevs.studentmanagement.security;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;

import java.util.List;

public class AppUserDetails extends User {

    private final int tokenVersion;
    private final boolean mustChangePassword;

    public AppUserDetails(com.mthimkhuludevs.studentmanagement.models.User user) {
        super(user.getUsername(),
                user.getPassword(),
                !Boolean.FALSE.equals(user.getEnabled()),
                true, true, true,
                List.of(new SimpleGrantedAuthority(user.getRole().getRoleName())));
        this.tokenVersion = user.currentTokenVersion();
        this.mustChangePassword = Boolean.TRUE.equals(user.getMustChangePassword());
    }

    public int getTokenVersion() {
        return tokenVersion;
    }

    public boolean isMustChangePassword() {
        return mustChangePassword;
    }
}
