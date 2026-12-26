use super::*;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub(super) struct MechaProgress {
    pub(super) seed: i64,
    pub(super) collected_ciphers: Vec<i64>,
    pub(super) gate_open: bool,
    pub(super) boss_defeated: bool,
    pub(super) boss_hp: i64,
    pub(super) checkpoint: String,
    pub(super) elapsed_time: f64,
    pub(super) damage_taken: i64,
    pub(super) hack_attempts: i64,
    pub(super) player_x: Option<f64>,
    pub(super) player_y: Option<f64>,
}

#[derive(Deserialize)]
pub(super) struct MechaResetRequest {
    seed: Option<i64>,
}

impl MechaProgress {
    fn validate(&self) -> Result<(), ApiError> {
        let invalid = || api_error(StatusCode::BAD_REQUEST, "Data progres misi tidak valid.");
        if self.seed < 0 || self.seed > u32::MAX as i64 {
            return Err(invalid());
        }
        let mut seen = [false; 4];
        for &id in &self.collected_ciphers {
            if !(0..=3).contains(&id) || seen[id as usize] {
                return Err(invalid());
            }
            seen[id as usize] = true;
        }
        if !(0..=160).contains(&self.boss_hp) {
            return Err(invalid());
        }
        if self.checkpoint != "starting_base" && self.checkpoint != "boss_gate" {
            return Err(invalid());
        }
        if !self.elapsed_time.is_finite()
            || self.elapsed_time < 0.0
            || self.damage_taken < 0
            || self.hack_attempts < 0
        {
            return Err(invalid());
        }
        if let (Some(x), Some(y)) = (self.player_x, self.player_y) {
            if !x.is_finite() || !y.is_finite() || !(0.0..=100.0).contains(&x) || !(0.0..=100.0).contains(&y) {
                return Err(invalid());
            }
        } else if self.player_x.is_some() || self.player_y.is_some() {
            return Err(invalid());
        }
        Ok(())
    }

    pub(super) fn load(conn: &Connection, user_id: i64) -> rusqlite::Result<Self> {
        let (
            seed,
            gate_open,
            boss_defeated,
            checkpoint,
            elapsed_time,
            damage_taken,
            hack_attempts,
            boss_hp,
            player_x,
            player_y,
        ) = conn.query_row(
            "SELECT mecha_seed, mecha_gate_open, mecha_boss_defeated, mecha_checkpoint,
                    mecha_elapsed_time, mecha_damage_taken, mecha_hack_attempts,
                    mecha_boss_hp, mecha_player_x, mecha_player_y
             FROM player_saves WHERE user_id = ?1",
            [user_id],
            |row| {
                Ok((
                    row.get::<_, i64>(0)?,
                    row.get::<_, bool>(1)?,
                    row.get::<_, bool>(2)?,
                    row.get::<_, String>(3)?,
                    row.get::<_, f64>(4)?,
                    row.get::<_, i64>(5)?,
                    row.get::<_, i64>(6)?,
                    row.get::<_, i64>(7)?,
                    row.get::<_, Option<f64>>(8)?,
                    row.get::<_, Option<f64>>(9)?,
                ))
            },
        )?;
        let mut stmt = conn.prepare(
            "SELECT cipher_id FROM mecha_player_ciphers WHERE user_id = ?1 ORDER BY cipher_id",
        )?;
        let collected_ciphers = stmt
            .query_map([user_id], |row| row.get(0))?
            .collect::<rusqlite::Result<Vec<i64>>>()?;
        Ok(Self {
            seed,
            collected_ciphers,
            gate_open,
            boss_defeated,
            boss_hp: if boss_defeated { 0 } else { boss_hp },
            checkpoint,
            elapsed_time,
            damage_taken,
            hack_attempts,
            player_x,
            player_y,
        })
    }
}

pub(super) async fn get_progress(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Result<([(header::HeaderName, &'static str); 1], Json<MechaProgress>), ApiError> {
    let user_id = session_user(&state, &headers)?;
    let progress = tokio::task::spawn_blocking(move || {
        let conn = lock(&state.db)?;
        MechaProgress::load(&conn, user_id).map_err(internal_error)
    })
    .await
    .map_err(internal_error)??;
    Ok(([(header::CACHE_CONTROL, "no-store")], Json(progress)))
}

pub(super) async fn save_progress(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(req): Json<MechaProgress>,
) -> Result<Json<MechaProgress>, ApiError> {
    let user_id = session_user(&state, &headers)?;
    req.validate()?;
    tokio::task::spawn_blocking(move || persist_progress(&state.db, user_id, req))
        .await
        .map_err(internal_error)?
        .map(Json)
}

pub(super) async fn reset_progress(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    body: Option<Json<MechaResetRequest>>,
) -> Result<Json<MechaProgress>, ApiError> {
    let user_id = session_user(&state, &headers)?;
    let new_seed = body.and_then(|Json(req)| req.seed).unwrap_or(0);
    if new_seed < 0 || new_seed > u32::MAX as i64 {
        return Err(api_error(StatusCode::BAD_REQUEST, "Seed misi tidak valid."));
    }
    tokio::task::spawn_blocking(move || clear_progress(&state.db, user_id, new_seed))
        .await
        .map_err(internal_error)?
        .map(Json)
}

fn persist_progress(
    db: &Mutex<Connection>,
    user_id: i64,
    req: MechaProgress,
) -> Result<MechaProgress, ApiError> {
    let mut conn = lock(db)?;
    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(internal_error)?;

    // Pastikan baris player_saves ada.
    tx.execute(
        "INSERT INTO player_saves (user_id) VALUES (?1) ON CONFLICT (user_id) DO NOTHING",
        [user_id],
    )
    .map_err(internal_error)?;

    for id in req.collected_ciphers {
        tx.execute(
            "INSERT INTO mecha_player_ciphers (user_id, cipher_id) VALUES (?1, ?2)
             ON CONFLICT (user_id, cipher_id) DO NOTHING",
            params![user_id, id],
        )
        .map_err(internal_error)?;
    }

    let boss_hp = if req.boss_defeated { 0 } else { req.boss_hp };
    tx.execute(
        "UPDATE player_saves SET
            mecha_seed = CASE WHEN mecha_seed = 0 AND ?1 > 0 THEN ?1 ELSE mecha_seed END,
            mecha_gate_open = CASE WHEN mecha_gate_open = 1 OR ?2 = 1 THEN 1 ELSE 0 END,
            mecha_boss_defeated = CASE WHEN mecha_boss_defeated = 1 OR ?3 = 1 THEN 1 ELSE 0 END,
            mecha_checkpoint = CASE WHEN mecha_checkpoint = 'boss_gate' OR ?4 = 'boss_gate' THEN 'boss_gate' ELSE 'starting_base' END,
            mecha_elapsed_time = CASE WHEN ?5 > mecha_elapsed_time THEN ?5 ELSE mecha_elapsed_time END,
            mecha_damage_taken = CASE WHEN ?6 > mecha_damage_taken THEN ?6 ELSE mecha_damage_taken END,
            mecha_hack_attempts = CASE WHEN ?7 > mecha_hack_attempts THEN ?7 ELSE mecha_hack_attempts END,
            mecha_boss_hp = CASE
                WHEN mecha_boss_defeated = 1 OR ?3 = 1 THEN 0
                WHEN ?8 < mecha_boss_hp THEN ?8
                ELSE mecha_boss_hp
            END,
            mecha_player_x = COALESCE(?9, mecha_player_x),
            mecha_player_y = COALESCE(?10, mecha_player_y),
            updated_at = CURRENT_TIMESTAMP
         WHERE user_id = ?11",
        params![
            req.seed,
            req.gate_open,
            req.boss_defeated,
            req.checkpoint,
            req.elapsed_time,
            req.damage_taken,
            req.hack_attempts,
            boss_hp,
            req.player_x,
            req.player_y,
            user_id,
        ],
    )
    .map_err(internal_error)?;

    let saved = MechaProgress::load(&tx, user_id).map_err(internal_error)?;
    tx.commit().map_err(internal_error)?;
    Ok(saved)
}

fn clear_progress(
    db: &Mutex<Connection>,
    user_id: i64,
    new_seed: i64,
) -> Result<MechaProgress, ApiError> {
    let mut conn = lock(db)?;
    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(internal_error)?;
    tx.execute(
        "DELETE FROM mecha_player_ciphers WHERE user_id = ?1",
        [user_id],
    )
    .map_err(internal_error)?;
    tx.execute(
        "UPDATE player_saves SET
            mecha_seed = ?1,
            mecha_gate_open = 0,
            mecha_boss_defeated = 0,
            mecha_checkpoint = 'starting_base',
            mecha_elapsed_time = 0.0,
            mecha_damage_taken = 0,
            mecha_hack_attempts = 0,
            mecha_boss_hp = 160,
            mecha_player_x = NULL,
            mecha_player_y = NULL,
            updated_at = CURRENT_TIMESTAMP
         WHERE user_id = ?2",
        params![new_seed, user_id],
    )
    .map_err(internal_error)?;
    let reset = MechaProgress::load(&tx, user_id).map_err(internal_error)?;
    tx.commit().map_err(internal_error)?;
    Ok(reset)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn setup_user(conn: &Connection, name: &str) -> i64 {
        conn.execute(
            "INSERT INTO users (username, password_hash) VALUES (?1, 'hash')",
            [name],
        )
        .unwrap();
        let id = conn.last_insert_rowid();
        conn.execute("INSERT INTO player_saves (user_id) VALUES (?1)", [id])
            .unwrap();
        id
    }

    #[test]
    fn isolates_ciphers_and_boss_progress_per_account_and_survives_reopen() {
        let dir = std::env::temp_dir().join(format!(
            "mecha_progress_test_{}_{}.db",
            std::process::id(),
            rand_core::OsRng.next_u32()
        ));
        let (user_a, user_b) = {
            let mut conn = Connection::open(&dir).unwrap();
            migrate_schema(&mut conn).unwrap();
            let a = setup_user(&conn, "akun_a");
            let b = setup_user(&conn, "akun_b");
            let db = Mutex::new(conn);

            // Akun A mengumpulkan Cipher A (0) dan B (1)
            let saved_a = persist_progress(
                &db,
                a,
                MechaProgress {
                    seed: 1234,
                    collected_ciphers: vec![0, 1],
                    gate_open: false,
                    boss_defeated: false,
                    boss_hp: 160,
                    checkpoint: "starting_base".into(),
                    elapsed_time: 18.5,
                    damage_taken: 20,
                    hack_attempts: 0,
                    player_x: Some(12.5),
                    player_y: Some(6.5),
                },
            )
            .unwrap();
            assert_eq!(saved_a.collected_ciphers, vec![0, 1]);
            assert!(!saved_a.boss_defeated);

            // Akun B mengalahkan boss
            let saved_b = persist_progress(
                &db,
                b,
                MechaProgress {
                    seed: 5678,
                    collected_ciphers: vec![0, 1, 3],
                    gate_open: true,
                    boss_defeated: true,
                    boss_hp: 0,
                    checkpoint: "boss_gate".into(),
                    elapsed_time: 95.0,
                    damage_taken: 40,
                    hack_attempts: 2,
                    player_x: Some(55.0),
                    player_y: Some(17.5),
                },
            )
            .unwrap();
            assert!(saved_b.boss_defeated);
            assert!(saved_b.gate_open);
            assert_eq!(saved_b.boss_hp, 0);

            // Request lama tidak boleh menghilangkan progres yang sudah tersimpan
            let stale_b = persist_progress(
                &db,
                b,
                MechaProgress {
                    seed: 9999,
                    collected_ciphers: vec![0],
                    gate_open: false,
                    boss_defeated: false,
                    boss_hp: 160,
                    checkpoint: "starting_base".into(),
                    elapsed_time: 10.0,
                    damage_taken: 0,
                    hack_attempts: 0,
                    player_x: Some(3.0),
                    player_y: Some(17.5),
                },
            )
            .unwrap();
            assert_eq!(stale_b.seed, 5678);
            assert_eq!(stale_b.collected_ciphers, vec![0, 1, 3]);
            assert!(stale_b.gate_open);
            assert!(stale_b.boss_defeated);
            assert_eq!(stale_b.boss_hp, 0);
            assert_eq!(stale_b.checkpoint, "boss_gate");
            (a, b)
        };

        // Simulasi server restart: buka koneksi SQLite baru
        let conn = Connection::open(&dir).unwrap();
        let loaded_a = MechaProgress::load(&conn, user_a).unwrap();
        let loaded_b = MechaProgress::load(&conn, user_b).unwrap();

        assert_eq!(loaded_a.seed, 1234);
        assert_eq!(loaded_a.collected_ciphers, vec![0, 1]);
        assert!(!loaded_a.gate_open);
        assert!(!loaded_a.boss_defeated);

        assert_eq!(loaded_b.seed, 5678);
        assert_eq!(loaded_b.collected_ciphers, vec![0, 1, 3]);
        assert!(loaded_b.gate_open);
        assert!(loaded_b.boss_defeated);
        assert_eq!(loaded_b.boss_hp, 0);
        assert_eq!(loaded_b.checkpoint, "boss_gate");

        // Reset Akun A tidak memengaruhi Akun B
        let db = Mutex::new(conn);
        let reset_a = clear_progress(&db, user_a, 4242).unwrap();
        assert_eq!(reset_a.seed, 4242);
        assert!(reset_a.collected_ciphers.is_empty());
        let still_b = MechaProgress::load(&db.lock().unwrap(), user_b).unwrap();
        assert!(still_b.boss_defeated);

        let _ = std::fs::remove_file(&dir);
    }
}
