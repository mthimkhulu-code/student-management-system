package com.mthimkhuludevs.studentmanagement.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;

class JwtAuthenticationFilterTest {

    private final JwtAuthenticationFilter filter = new JwtAuthenticationFilter(
            mock(JwtService.class),
            mock(CustomUserDetailsService.class)
    );

    @Test
    void acceptsStandardBearerHeader() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer abc123");

        assertEquals("abc123", filter.getTokenFromRequest(request));
    }

    @Test
    void acceptsBearerSchemeWithoutCaseSensitivity() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "bEaReR abc123");

        assertEquals("abc123", filter.getTokenFromRequest(request));
    }

    @Test
    void trimsWhitespaceAroundToken() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer   abc123  ");

        assertEquals("abc123", filter.getTokenFromRequest(request));
    }

    @Test
    void rejectsMissingOrEmptyBearerToken() {
        MockHttpServletRequest missing = new MockHttpServletRequest();
        MockHttpServletRequest empty = new MockHttpServletRequest();
        empty.addHeader("Authorization", "Bearer   ");

        assertNull(filter.getTokenFromRequest(missing));
        assertNull(filter.getTokenFromRequest(empty));
    }

    @Test
    void rejectsUnsupportedAuthorizationScheme() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Basic abc123");

        assertNull(filter.getTokenFromRequest(request));
    }
}
