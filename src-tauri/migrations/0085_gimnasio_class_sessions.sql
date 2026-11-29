-- Gimnasios Y1 (slice 3): sesiones de clase, cupo y reservas (Y0 §4.3–§4.4 / §5).
-- Crédito de pack se descuenta al marcar asistencia (attended), no al reservar.
-- Profes = workshop_resources (professional_id).

CREATE TABLE IF NOT EXISTS class_sessions (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    title               TEXT NOT NULL,
    professional_id     INTEGER REFERENCES workshop_resources(id),
    starts_at           TEXT NOT NULL,
    ends_at             TEXT NOT NULL,
    capacity            INTEGER NOT NULL DEFAULT 10
                        CHECK (capacity >= 1),
    room                TEXT,
    created_at          TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    updated_at          TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_class_sessions_starts
    ON class_sessions(starts_at);

CREATE INDEX IF NOT EXISTS idx_class_sessions_professional
    ON class_sessions(professional_id, starts_at);

CREATE TABLE IF NOT EXISTS class_bookings (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id      INTEGER NOT NULL REFERENCES class_sessions(id),
    customer_id     INTEGER NOT NULL REFERENCES customers(id),
    membership_id   INTEGER REFERENCES memberships(id),
    status          TEXT NOT NULL DEFAULT 'booked'
                    CHECK (status IN ('booked', 'cancelled', 'attended', 'no_show')),
    created_at      TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_class_bookings_session_status
    ON class_bookings(session_id, status);

CREATE INDEX IF NOT EXISTS idx_class_bookings_customer
    ON class_bookings(customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_class_bookings_membership
    ON class_bookings(membership_id);
