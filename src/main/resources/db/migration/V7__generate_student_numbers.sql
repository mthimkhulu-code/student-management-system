-- Allocate student numbers safely from the database sequence.
-- Start at 10000000 when there are no existing numeric student numbers,
-- otherwise continue after the highest existing numeric student number.
CREATE SEQUENCE student_number_seq
    START WITH 10000000
    MINVALUE 10000000
    NO CYCLE;

DO $$
DECLARE
    highest_student_number NUMERIC;
BEGIN
    SELECT MAX(student_number::NUMERIC)
      INTO highest_student_number
      FROM students
     WHERE student_number ~ '^[0-9]+$';

    IF highest_student_number IS NULL OR highest_student_number < 10000000 THEN
        PERFORM setval('student_number_seq', 10000000, FALSE);
    ELSE
        IF highest_student_number >= 9223372036854775807 THEN
            RAISE EXCEPTION 'Existing student number is too large for the student number sequence.';
        END IF;

        PERFORM setval('student_number_seq', highest_student_number::BIGINT, TRUE);
    END IF;
END $$;
