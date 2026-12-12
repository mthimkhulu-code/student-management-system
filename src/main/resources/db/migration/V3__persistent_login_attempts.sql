CREATE TABLE login_attempts (
    username VARCHAR(100) PRIMARY KEY,
    failed_attempts INTEGER NOT NULL,
    last_failed_at TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT chk_login_attempts_non_negative
        CHECK (failed_attempts >= 0)
);
