package com.mthimkhuludevs.studentmanagement.security;

import io.jsonwebtoken.Jwts;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.userdetails.User;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
class JwtServiceTest {

    @Autowired
    private JwtService jwtService;

    @Test
    void generatedTokenContainsSubjectAndExpirationAndValidatesForCorrectUser() {
        var user = User.withUsername("jwt-test-user")
                .password("password")
                .authorities("ROLE_STUDENT")
                .build();

        String token = jwtService.generateToken(user);

        assertNotNull(jwtService.extractExpiration(token));
        assertTrue(jwtService.isTokenValid(token, user));
    }

    @Test
    void tokenDoesNotValidateForAnotherUser() {
        var originalUser = User.withUsername("jwt-test-user")
                .password("password")
                .authorities("ROLE_STUDENT")
                .build();
        var anotherUser = User.withUsername("another-user")
                .password("password")
                .authorities("ROLE_STUDENT")
                .build();

        String token = jwtService.generateToken(originalUser);

        assertFalse(jwtService.isTokenValid(token, anotherUser));
    }
}
