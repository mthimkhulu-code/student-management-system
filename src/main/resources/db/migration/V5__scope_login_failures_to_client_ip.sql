ALTER TABLE login_failure_events
    ADD COLUMN client_ip VARCHAR(45);

UPDATE login_failure_events
SET client_ip = 'unknown'
WHERE client_ip IS NULL;

ALTER TABLE login_failure_events
    ALTER COLUMN client_ip SET NOT NULL;

CREATE INDEX idx_login_failure_events_username_ip_failed_at
    ON login_failure_events (username, client_ip, failed_at);
