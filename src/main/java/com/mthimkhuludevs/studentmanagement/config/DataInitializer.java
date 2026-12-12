package com.mthimkhuludevs.studentmanagement.config;

import com.mthimkhuludevs.studentmanagement.models.Role;
import com.mthimkhuludevs.studentmanagement.models.User;
import com.mthimkhuludevs.studentmanagement.repository.RoleRepository;
import com.mthimkhuludevs.studentmanagement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private static final int MIN_ADMIN_PASSWORD_LENGTH = 12;
    // The password that used to be hard-coded here. It is public, so it must never work again.
    private static final String LEAKED_PASSWORD = "admin123";

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.username}")
    private String adminUsername;

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    @Override
    @Transactional
    public void run(String... args) {
        Role adminRole = ensureRole("ADMIN");
        ensureRole("LECTURER");
        ensureRole("STUDENT");

        boolean strongPassword = adminPassword != null
                && adminPassword.length() >= MIN_ADMIN_PASSWORD_LENGTH;

        lockDownLeakedAccount(strongPassword);

        if (userRepository.existsByUsername(adminUsername)) {
            return;
        }
        if (!strongPassword) {
            log.warn("No admin account created. Set ADMIN_PASSWORD (at least {} characters) and restart.",
                    MIN_ADMIN_PASSWORD_LENGTH);
            return;
        }

        User admin = new User();
        admin.setUsername(adminUsername);
        admin.setEmail(adminEmail);
        admin.setPassword(passwordEncoder.encode(adminPassword));
        admin.setEnabled(true);
        admin.setMustChangePassword(false);
        admin.setTokenVersion(0);
        admin.setCreatedAt(LocalDateTime.now());
        admin.setRole(adminRole);
        userRepository.save(admin);
        log.info("Admin account '{}' created.", adminUsername);
    }

    private void lockDownLeakedAccount(boolean strongPassword) {
        userRepository.findByUsername("admin").ifPresent(user -> {
            if (!passwordEncoder.matches(LEAKED_PASSWORD, user.getPassword())) {
                return;
            }
            if (strongPassword) {
                user.setPassword(passwordEncoder.encode(adminPassword));
                user.setEnabled(true);
                log.warn("Replaced the old default password on the 'admin' account.");
            } else {
                user.setEnabled(false);
                log.warn("Disabled the 'admin' account: it still used the public default password.");
            }
            user.invalidateTokens();
            userRepository.save(user);
        });
    }

    private Role ensureRole(String name) {
        return roleRepository.findByRoleName(name).orElseGet(() -> {
            Role role = new Role();
            role.setRoleName(name);
            return roleRepository.save(role);
        });
    }
}
