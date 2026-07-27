package com.mthimkhuludevs.studentmanagement.config;

import com.mthimkhuludevs.studentmanagement.models.Role;
import com.mthimkhuludevs.studentmanagement.models.User;
import com.mthimkhuludevs.studentmanagement.repository.RoleRepository;
import com.mthimkhuludevs.studentmanagement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {

        Role adminRole = roleRepository.findByRoleName("ADMIN")
                .orElseGet(() -> {
                    Role role = new Role();
                    role.setRoleName("ADMIN");
                    return roleRepository.save(role);
                });

        roleRepository.findByRoleName("LECTURER")
                .orElseGet(() -> {
                    Role role = new Role();
                    role.setRoleName("LECTURER");
                    return roleRepository.save(role);
                });

        roleRepository.findByRoleName("STUDENT")
                .orElseGet(() -> {
                    Role role = new Role();
                    role.setRoleName("STUDENT");
                    return roleRepository.save(role);
                });

        if (!userRepository.existsByUsername("admin")) {

            User admin = new User();

            admin.setUsername("admin");
            admin.setEmail("admin@studentmanagement.com");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setEnabled(true);
            admin.setCreatedAt(LocalDateTime.now());
            admin.setRole(adminRole);

            userRepository.save(admin);

            userRepository.save(admin);
        }

    }

}