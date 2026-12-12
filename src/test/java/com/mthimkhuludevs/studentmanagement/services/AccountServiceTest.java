package com.mthimkhuludevs.studentmanagement.services;

import com.mthimkhuludevs.studentmanagement.dto.response.AccountCredentials;
import com.mthimkhuludevs.studentmanagement.models.User;
import com.mthimkhuludevs.studentmanagement.repository.RoleRepository;
import com.mthimkhuludevs.studentmanagement.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AccountServiceTest {

    @Test
    void resettingPasswordDoesNotReactivateDisabledAccount() {
        UserRepository userRepository = mock(UserRepository.class);
        RoleRepository roleRepository = mock(RoleRepository.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        AccountService service = new AccountService(
                userRepository, roleRepository, passwordEncoder);

        User user = new User();
        user.setUserId(1L);
        user.setUsername("student1");
        user.setEnabled(false);
        user.setTokenVersion(2);
        user.setMustChangePassword(false);

        when(passwordEncoder.encode(any(String.class))).thenReturn("encoded-password");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AccountCredentials credentials = service.resetPassword(user);

        assertFalse(user.getEnabled());
        assertTrue(user.getMustChangePassword());
        assertEquals(3, user.currentTokenVersion());
        assertEquals("student1", credentials.username());
        assertEquals("encoded-password", user.getPassword());
        verify(userRepository).save(user);
    }
}
