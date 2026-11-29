-- Gimnasios Y1 (slice 2): check-ins de recepción (Y0 §4.4 / §5).
-- Resultado: ok | debt | expired | no_membership | no_credit.

CREATE TABLE IF NOT EXISTS check_ins (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id     INTEGER NOT NULL REFERENCES customers(id),
    membership_id   INTEGER REFERENCES memberships(id),
    at              TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    result          TEXT NOT NULL
                    CHECK (result IN ('ok', 'debt', 'expired', 'no_membership', 'no_credit')),
    note            TEXT,
    device_label    TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_check_ins_at
    ON check_ins(at DESC);

CREATE INDEX IF NOT EXISTS idx_check_ins_customer_at
    ON check_ins(customer_id, at DESC);

CREATE INDEX IF NOT EXISTS idx_check_ins_result_at
    ON check_ins(result, at DESC);
