package com.mthimkhuludevs.studentmanagement.services;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class StudentNumberGeneratorTest {

    @Test
    void returnsTheNextNumberFromTheDatabaseSequence() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        when(jdbcTemplate.queryForObject("SELECT nextval('student_number_seq')", Long.class))
                .thenReturn(10000000L);

        StudentNumberGenerator generator = new StudentNumberGenerator(jdbcTemplate);

        assertEquals("10000000", generator.nextStudentNumber());
        verify(jdbcTemplate).queryForObject("SELECT nextval('student_number_seq')", Long.class);
    }
}
