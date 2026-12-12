package com.mthimkhuludevs.studentmanagement.security;

import com.mthimkhuludevs.studentmanagement.models.Role;
import com.mthimkhuludevs.studentmanagement.models.User;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AppUserDetailsTest {

    @Test
    void treatsNullEnabledStatusAsDisabled() {
        User user = userWithEnabledStatus(null);

        assertFalse(new AppUserDetails(user).isEnabled());
    }

    @Test
    void allowsOnlyExplicitlyEnabledAccounts() {
        assertTrue(new AppUserDetails(userWithEnabledStatus(true)).isEnabled());
        assertFalse(new AppUserDetails(userWithEnabledStatus(false)).isEnabled());
    }

    private User userWithEnabledStatus(Boolean enabled) {
        Role role = new Role();
        role.setRoleName("STUDENT");

        User user = new User();
        user.setUsername("test-user");
        user.setPassword("encoded-password");
        user.setEnabled(enabled);
        user.setRole(role);
        return user;
    }
}
