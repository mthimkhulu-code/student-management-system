-- Backfill legacy nullable account-security fields before making them mandatory.
-- Existing NULL enabled values previously behaved as enabled; preserve that status.
UPDATE users SET enabled = TRUE WHERE enabled IS NULL;
UPDATE users SET must_change_password = FALSE WHERE must_change_password IS NULL;
UPDATE users SET token_version = 0 WHERE token_version IS NULL;

ALTER TABLE users ALTER COLUMN enabled SET DEFAULT TRUE;
ALTER TABLE users ALTER COLUMN enabled SET NOT NULL;
ALTER TABLE users ALTER COLUMN must_change_password SET DEFAULT FALSE;
ALTER TABLE users ALTER COLUMN must_change_password SET NOT NULL;
ALTER TABLE users ALTER COLUMN token_version SET DEFAULT 0;
ALTER TABLE users ALTER COLUMN token_version SET NOT NULL;

-- Detect existing duplicates rather than silently deleting academic records.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM enrollments
        GROUP BY student_id, course_id
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate student/course enrolments exist. Resolve them before applying V6.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM lecturer_courses
        GROUP BY lecturer_id, course_id
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate lecturer/course assignments exist. Resolve them before applying V6.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM program_courses
        GROUP BY program_id, course_id
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate programme/course assignments exist. Resolve them before applying V6.';
    END IF;
END $$;

-- These constraints protect against concurrent requests bypassing service-level duplicate checks.
CREATE UNIQUE INDEX uk_enrollments_student_course
    ON enrollments (student_id, course_id);

CREATE UNIQUE INDEX uk_lecturer_courses_lecturer_course
    ON lecturer_courses (lecturer_id, course_id);

CREATE UNIQUE INDEX uk_program_courses_program_course
    ON program_courses (program_id, course_id);
