ALTER TABLE player_saves ADD COLUMN mecha_seed INTEGER NOT NULL DEFAULT 0;
ALTER TABLE player_saves ADD COLUMN mecha_gate_open INTEGER NOT NULL DEFAULT 0 CHECK (mecha_gate_open IN (0, 1));
ALTER TABLE player_saves ADD COLUMN mecha_boss_defeated INTEGER NOT NULL DEFAULT 0 CHECK (mecha_boss_defeated IN (0, 1));
ALTER TABLE player_saves ADD COLUMN mecha_checkpoint TEXT NOT NULL DEFAULT 'starting_base' CHECK (mecha_checkpoint IN ('starting_base', 'boss_gate'));
ALTER TABLE player_saves ADD COLUMN mecha_elapsed_time REAL NOT NULL DEFAULT 0.0;
ALTER TABLE player_saves ADD COLUMN mecha_damage_taken INTEGER NOT NULL DEFAULT 0;
ALTER TABLE player_saves ADD COLUMN mecha_hack_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE player_saves ADD COLUMN mecha_boss_hp INTEGER NOT NULL DEFAULT 160;
ALTER TABLE player_saves ADD COLUMN mecha_player_x REAL;
ALTER TABLE player_saves ADD COLUMN mecha_player_y REAL;

CREATE TABLE IF NOT EXISTS mecha_player_ciphers (
    user_id INTEGER NOT NULL REFERENCES player_saves(user_id) ON DELETE CASCADE,
    cipher_id INTEGER NOT NULL CHECK (cipher_id BETWEEN 0 AND 3),
    PRIMARY KEY (user_id, cipher_id)
);
