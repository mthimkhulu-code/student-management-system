package com.mthimkhuludevs.studentmanagement.services;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Generates student numbers using a PostgreSQL sequence.
 * The database sequence makes allocation safe when administrators add students concurrently.
 */
@Component
@RequiredArgsConstructor
public class StudentNumberGenerator {

    private final JdbcTemplate jdbcTemplate;

    public String nextStudentNumber() {
        Long number = jdbcTemplate.queryForObject(
                "SELECT nextval('student_number_seq')",
                Long.class
        );

        if (number == null) {
            throw new IllegalStateException("Could not generate a student number.");
        }

        return number.toString();
    }
}
