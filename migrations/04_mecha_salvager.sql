CREATE TABLE IF NOT EXISTS mecha_runs (
    id INTEGER PRIMARY KEY,
    pilot TEXT NOT NULL CHECK (length(trim(pilot)) > 0),
    elapsed_time REAL NOT NULL CHECK (elapsed_time >= 0),
    damage_taken INTEGER NOT NULL CHECK (damage_taken >= 0),
    hack_attempts INTEGER NOT NULL CHECK (hack_attempts >= 0),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS mecha_runs_rank ON mecha_runs (elapsed_time ASC, damage_taken ASC);
