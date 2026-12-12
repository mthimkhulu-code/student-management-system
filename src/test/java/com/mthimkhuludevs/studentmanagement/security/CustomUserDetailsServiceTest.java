package com.mthimkhuludevs.studentmanagement.security;

import com.mthimkhuludevs.studentmanagement.models.Role;
import com.mthimkhuludevs.studentmanagement.models.User;
import com.mthimkhuludevs.studentmanagement.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CustomUserDetailsServiceTest {

    @Test
    void rejectsAccountsWithoutARole() {
        UserRepository repository = mock(UserRepository.class);
        User user = new User();
        user.setUsername("orphan-user");
        when(repository.findByUsername("orphan-user")).thenReturn(Optional.of(user));

        CustomUserDetailsService service = new CustomUserDetailsService(repository);

        assertThrows(UsernameNotFoundException.class,
                () -> service.loadUserByUsername("orphan-user"));
    }

    @Test
    void rejectsAccountsWithUnrecognisedRoles() {
        UserRepository repository = mock(UserRepository.class);
        Role role = new Role();
        role.setRoleName("SUPERUSER");

        User user = new User();
        user.setUsername("unknown-role-user");
        user.setRole(role);
        when(repository.findByUsername("unknown-role-user")).thenReturn(Optional.of(user));

        CustomUserDetailsService service = new CustomUserDetailsService(repository);

        assertThrows(UsernameNotFoundException.class,
                () -> service.loadUserByUsername("unknown-role-user"));
    }
}
