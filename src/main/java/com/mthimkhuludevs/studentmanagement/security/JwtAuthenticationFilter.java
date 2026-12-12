package com.mthimkhuludevs.studentmanagement.security;

import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService customUserDetailsService;

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain)
            throws ServletException, IOException {

        String token = getTokenFromRequest(request);

        if (token != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            AppUserDetails user = resolveUser(token);

            if (user != null) {
                String path = request.getRequestURI().substring(request.getContextPath().length());

                if (user.isMustChangePassword()
                        && path.startsWith("/api/")
                        && !path.startsWith("/api/auth/")
                        && !path.equals("/api/me")) {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.setContentType("application/json");
                    response.getWriter().write(
                            "{\"status\":403,\"message\":\"Change your temporary password first.\"}");
                    return;
                }

                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        }

        filterChain.doFilter(request, response);
    }

    /** Returns null for any token that is bad, expired, revoked or belongs to a disabled account. */
    private AppUserDetails resolveUser(String token) {
        try {
            String username = jwtService.extractUsername(token);
            AppUserDetails user =
                    (AppUserDetails) customUserDetailsService.loadUserByUsername(username);
            boolean usable = user.isEnabled()
                    && jwtService.isTokenValid(token, user)
                    && jwtService.extractTokenVersion(token) == user.getTokenVersion();
            return usable ? user : null;
        } catch (JwtException | IllegalArgumentException | UsernameNotFoundException e) {
            return null;
        }
    }

    String getTokenFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");

        if (!StringUtils.hasText(bearerToken)) {
            return null;
        }

        bearerToken = bearerToken.trim();

        if (bearerToken.regionMatches(true, 0, "Bearer ", 0, 7)) {
            String token = bearerToken.substring(7).trim();
            return StringUtils.hasText(token) ? token : null;
        }

        return null;
    }
}
