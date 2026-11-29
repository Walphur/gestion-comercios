-- Gimnasios Y1 (slice 1): planes, membresías y cuotas.
-- Semáforo de acceso y setting gym_access_on_debt (default block).
-- Sin check-ins / clases en esta migración (Y1 slices siguientes).

CREATE TABLE IF NOT EXISTS membership_plans (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL,
    kind            TEXT NOT NULL
                    CHECK (kind IN ('mensual', 'semanal', 'diario', 'pack')),
    price           REAL NOT NULL DEFAULT 0,
    duration_days   INTEGER,
    class_credits   INTEGER,
    active          INTEGER NOT NULL DEFAULT 1,
    created_at      TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_membership_plans_active
    ON membership_plans(active, name);

CREATE TABLE IF NOT EXISTS memberships (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id         INTEGER NOT NULL REFERENCES customers(id),
    plan_id             INTEGER NOT NULL REFERENCES membership_plans(id),
    status              TEXT NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active', 'paused', 'expired', 'cancelled')),
    starts_on           TEXT NOT NULL,
    ends_on             TEXT,
    credits_remaining   INTEGER,
    created_at          TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    updated_at          TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_memberships_customer
    ON memberships(customer_id, status);

CREATE INDEX IF NOT EXISTS idx_memberships_status_ends
    ON memberships(status, ends_on);

CREATE INDEX IF NOT EXISTS idx_memberships_plan
    ON memberships(plan_id);

CREATE TABLE IF NOT EXISTS membership_charges (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    membership_id   INTEGER NOT NULL REFERENCES memberships(id),
    due_on          TEXT NOT NULL,
    amount          REAL NOT NULL DEFAULT 0,
    paid_amount     REAL NOT NULL DEFAULT 0,
    status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'partial', 'paid', 'void')),
    sale_id         INTEGER,
    created_at      TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_membership_charges_membership
    ON membership_charges(membership_id, status);

CREATE INDEX IF NOT EXISTS idx_membership_charges_due
    ON membership_charges(due_on, status);

-- Deuda vs acceso: block | warn | allow. Default block (Y0 §3).
INSERT INTO settings (key, value) VALUES ('gym_access_on_debt', 'block')
ON CONFLICT(key) DO NOTHING;
