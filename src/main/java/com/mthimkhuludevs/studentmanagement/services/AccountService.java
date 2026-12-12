package com.mthimkhuludevs.studentmanagement.services;

import com.mthimkhuludevs.studentmanagement.dto.response.AccountCredentials;
import com.mthimkhuludevs.studentmanagement.models.Role;
import com.mthimkhuludevs.studentmanagement.models.User;
import com.mthimkhuludevs.studentmanagement.repository.RoleRepository;
import com.mthimkhuludevs.studentmanagement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;

/** Creates and updates the login accounts that belong to students and lecturers. */
@Service
@RequiredArgsConstructor
@Transactional
public class AccountService {

    // No look-alike characters such as O/0 or l/1.
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz123456789";
    private static final int TEMP_PASSWORD_LENGTH = 14;

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom random = new SecureRandom();

    public record NewAccount(User user, AccountCredentials credentials) {
    }

    public NewAccount create(String username, String email, String roleName) {
        requireFree(null, username, email);
        Role role = roleRepository.findByRoleName(roleName)
                .orElseThrow(() -> new IllegalStateException("Missing role " + roleName));
        String password = randomPassword();

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setEnabled(true);
        user.setMustChangePassword(true);
        user.setTokenVersion(0);
        user.setCreatedAt(LocalDateTime.now());
        user.setRole(role);
        return new NewAccount(userRepository.save(user), new AccountCredentials(username, password));
    }

    public void update(User user, String username, String email) {
        requireFree(user, username, email);
        user.setUsername(username);
        user.setEmail(email);
        userRepository.save(user);
    }

    public AccountCredentials resetPassword(User user) {
        String password = randomPassword();
        user.setPassword(passwordEncoder.encode(password));
        user.setMustChangePassword(true);
        user.invalidateTokens();
        userRepository.save(user);
        return new AccountCredentials(user.getUsername(), password);
    }

    public void delete(User user) {
        userRepository.delete(user);
    }

    private void requireFree(User current, String username, String email) {
        userRepository.findByUsername(username).ifPresent(other -> {
            if (current == null || !other.getUserId().equals(current.getUserId())) {
                throw new IllegalArgumentException("That username is already taken.");
            }
        });
        userRepository.findByEmail(email).ifPresent(other -> {
            if (current == null || !other.getUserId().equals(current.getUserId())) {
                throw new IllegalArgumentException("That email already belongs to an account.");
            }
        });
    }

    private String randomPassword() {
        StringBuilder password = new StringBuilder(TEMP_PASSWORD_LENGTH);
        for (int i = 0; i < TEMP_PASSWORD_LENGTH; i++) {
            password.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return password.toString();
    }
}
