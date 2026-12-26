use crate::basis::{validate_basis_hack, HackValidation};
use crate::entities::{
    Boss, BossAttackMode, Checkpoint, CipherItem, Drone, Player, StaticLaser,
};
use crate::linalg::{point_to_segment_distance, trainer_can_see, Vec2};
use crate::map::{
    StationMap, TileKind, BOSS_GATE_CHECKPOINT_POS, GATE_CONSOLE_POS, STARTING_BASE_POS,
    TERMINAL_POS,
};
use crate::markov::{
    advance, sample, ALERT_BIAS_TRANSITION, DRONE_TRANSITION, DroneState,
};
use serde::{Deserialize, Serialize};

pub const PLAYER_RADIUS: f32 = 0.30;
pub const WALK_SPEED: f32 = 4.4;
pub const SPRINT_SPEED: f32 = 7.2;
pub const OIL_SLIP_MULTIPLIER: f32 = 1.65;
pub const SPRINT_ENERGY_COST: f32 = 5.0; // per detik
pub const IDLE_REGEN_INTERVAL: f32 = 5.0; // detik diam
pub const IDLE_REGEN_AMOUNT: f32 = 2.0;

pub const LASER_DAMAGE: i32 = 20;
pub const MONSTER_LIGHT_DAMAGE: i32 = 15;
pub const MONSTER_HEAVY_DAMAGE: i32 = 30;

pub const MELEE_DAMAGE: i32 = 20;
pub const MELEE_COOLDOWN: f32 = 0.8;
pub const MELEE_DURATION: f32 = 0.2;
pub const MELEE_RANGE: f32 = 1.0;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum GamePhase {
    Playing,
    GameOver,
    Victory,
}

#[derive(Clone, Debug, Serialize)]
pub struct NearbyPrompt {
    pub kind: String,
    pub label: String,
}

#[derive(Clone, Debug, Serialize)]
pub struct WindZone {
    pub id: usize,
    pub center: Vec2,
    pub radius: f32,
    pub strength: f32,
}

#[derive(Clone, Debug, Deserialize)]
pub struct SavedProgress {
    pub collected_ciphers: Vec<usize>,
    pub gate_open: bool,
    pub boss_defeated: bool,
    pub boss_hp: i32,
    pub checkpoint: String,
    pub elapsed_time: f32,
    pub damage_taken: i32,
    pub hack_attempts: u32,
    pub player_x: Option<f32>,
    pub player_y: Option<f32>,
}

#[derive(Clone, Debug, Serialize)]
pub struct GameSnapshot {
    pub phase: GamePhase,
    pub status_message: String,
    pub death_reason: String,
    pub elapsed_time: f32,
    pub damage_taken: i32,
    pub hack_attempts: u32,
    pub gate_open: bool,
    pub target_vector: Vec2,
    pub player: Player,
    pub player_wind: Vec2,
    pub wind_zones: Vec<WindZone>,
    pub drones: Vec<Drone>,
    pub lasers: Vec<StaticLaser>,
    pub ciphers: Vec<CipherItem>,
    pub boss: Boss,
    pub nearby: Option<NearbyPrompt>,
    pub events: Vec<String>,
}

pub struct MechaEngine {
    pub map: StationMap,
    pub player: Player,
    pub player_wind: Vec2,
    pub wind_zones: Vec<WindZone>,
    pub drones: Vec<Drone>,
    pub lasers: Vec<StaticLaser>,
    pub ciphers: Vec<CipherItem>,
    pub boss: Boss,
    pub target_vector: Vec2,
    pub phase: GamePhase,
    pub status_message: String,
    pub death_reason: String,
    pub elapsed_time: f32,
    pub damage_taken: i32,
    pub hack_attempts: u32,
    pub rng_seed: u32,
    pub events: Vec<String>,
}

impl MechaEngine {
    pub fn new(seed: u32) -> Self {
        let map = StationMap::new();
        let mut engine = Self {
            map,
            player: Player {
                pos: STARTING_BASE_POS,
                vel: Vec2::new(0.0, 0.0),
                facing: Vec2::new(1.0, 0.0),
                hp: 100,
                max_hp: 100,
                energy: 100.0,
                max_energy: 100.0,
                idle_timer: 0.0,
                attack_cooldown: 0.0,
                attack_timer: 0.0,
                invuln_timer: 0.0,
                checkpoint: Checkpoint::StartingBase,
                on_oil: false,
                sprinting: false,
            },
            player_wind: Vec2::new(0.0, 0.0),
            wind_zones: Vec::new(),
            drones: Vec::new(),
            lasers: Vec::new(),
            ciphers: Vec::new(),
            boss: Boss {
                pos: Vec2::new(56.5, 17.5),
                vel: Vec2::new(0.0, 0.0),
                facing: Vec2::new(-1.0, 0.0),
                hp: 160,
                max_hp: 160,
                state: DroneState::Patrol,
                markov_dist: [1.0, 0.0, 0.0],
                markov_timer: 1.5,
                attack_mode: BossAttackMode::Idle,
                attack_timer: 0.0,
                telegraph_pos: Vec2::new(56.5, 17.5),
                telegraph_radius: 2.3,
                hit_flash: 0.0,
                alive: true,
            },
            target_vector: Vec2::new(7.0, 5.0),
            phase: GamePhase::Playing,
            status_message: "Jelajahi stasiun, hindari laser & lubang luar angkasa, kumpulkan Cipher Vector!".into(),
            death_reason: String::new(),
            elapsed_time: 0.0,
            damage_taken: 0,
            hack_attempts: 0,
            rng_seed: if seed == 0 { 42 } else { seed },
            events: Vec::new(),
        };
        engine.init_hazards_and_items();
        engine
    }

    fn next_rand(&mut self) -> u32 {
        self.rng_seed = self
            .rng_seed
            .wrapping_mul(1_664_525)
            .wrapping_add(1_013_904_223);
        self.rng_seed
    }

    fn init_hazards_and_items(&mut self) {
        self.drones = vec![
            Drone {
                id: 0,
                name: "Sentinel-01 (Laser Hall)".into(),
                pos: Vec2::new(15.0, 17.5),
                facing: Vec2::new(1.0, 0.0),
                waypoints: vec![Vec2::new(14.0, 17.5), Vec2::new(22.5, 17.5)],
                wp_index: 1,
                laser_angle: 0.0,
                laser_speed: 1.35,
                laser_range: 5.5,
                laser_end: Vec2::new(20.5, 17.5),
                markov_dist: [1.0, 0.0, 0.0],
                state: DroneState::Patrol,
                markov_timer: 1.8,
            },
            Drone {
                id: 1,
                name: "Sentinel-02 (North Bay)".into(),
                pos: Vec2::new(30.5, 7.5),
                facing: Vec2::new(1.0, 0.0),
                waypoints: vec![Vec2::new(28.5, 7.5), Vec2::new(36.5, 7.5)],
                wp_index: 1,
                laser_angle: 1.57,
                laser_speed: -1.45,
                laser_range: 5.2,
                laser_end: Vec2::new(30.5, 10.0),
                markov_dist: [1.0, 0.0, 0.0],
                state: DroneState::Patrol,
                markov_timer: 2.1,
            },
            Drone {
                id: 2,
                name: "Sentinel-03 (Courtyard)".into(),
                pos: Vec2::new(32.5, 12.8),
                facing: Vec2::new(1.0, 0.0),
                waypoints: vec![
                    Vec2::new(27.5, 12.8),
                    Vec2::new(37.5, 12.8),
                    Vec2::new(37.5, 17.5),
                    Vec2::new(31.5, 22.0),
                    Vec2::new(26.5, 17.5),
                ],
                wp_index: 1,
                laser_angle: 0.6,
                laser_speed: 1.6,
                laser_range: 5.8,
                laser_end: Vec2::new(35.0, 15.0),
                markov_dist: [1.0, 0.0, 0.0],
                state: DroneState::Patrol,
                markov_timer: 1.6,
            },
            Drone {
                id: 3,
                name: "Sentinel-04 (South Bay)".into(),
                pos: Vec2::new(31.0, 27.5),
                facing: Vec2::new(1.0, 0.0),
                waypoints: vec![Vec2::new(28.5, 27.5), Vec2::new(39.0, 27.5)],
                wp_index: 1,
                laser_angle: 3.14,
                laser_speed: 1.5,
                laser_range: 5.2,
                laser_end: Vec2::new(27.0, 27.5),
                markov_dist: [1.0, 0.0, 0.0],
                state: DroneState::Patrol,
                markov_timer: 2.0,
            },
        ];

        self.lasers = vec![
            StaticLaser {
                id: 0,
                origin: Vec2::new(19.5, 6.5),
                angle: 0.4,
                angular_speed: 1.5,
                range: 4.5,
                end: Vec2::new(23.0, 6.5),
            },
            StaticLaser {
                id: 1,
                origin: Vec2::new(19.5, 28.5),
                angle: 2.2,
                angular_speed: -1.5,
                range: 4.5,
                end: Vec2::new(16.0, 28.5),
            },
            StaticLaser {
                id: 2,
                origin: Vec2::new(34.5, 19.5),
                angle: 1.1,
                angular_speed: 1.8,
                range: 4.8,
                end: Vec2::new(34.5, 23.0),
            },
        ];

        // Target pool: setiap target memiliki solusi bulat yang rapi pada basis A=(1,1), B=(2,1)
        let targets = [
            Vec2::new(7.0, 5.0), // 3*(1,1) + 2*(2,1)
            Vec2::new(5.0, 4.0), // 3*(1,1) + 1*(2,1)
            Vec2::new(8.0, 5.0), // 2*(1,1) + 3*(2,1)
        ];
        let t_idx = (self.rng_seed as usize) % targets.len();
        self.target_vector = targets[t_idx];

        // Lokasi salvage room kandidat (semua sudah terverifikasi dapat dijangkau)
        let mut spots = vec![
            Vec2::new(6.5, 6.5),   // Top-Left Storage
            Vec2::new(4.5, 22.0),  // Mid-Lower-Left Workshop
            Vec2::new(16.5, 3.8),  // Upper Barracks Cell
            Vec2::new(22.5, 31.5), // Lower Barracks Cell
            Vec2::new(34.5, 3.5),  // North Holo Room
            Vec2::new(33.5, 32.0), // South Salvage Workshop
            Vec2::new(45.5, 28.5), // Lower Tech Room
            Vec2::new(31.5, 12.8), // Courtyard North
        ];
        // Acak urutan spot menggunakan seed deterministik (Fisher-Yates)
        for i in (1..spots.len()).rev() {
            let j = (self.next_rand() as usize) % (i + 1);
            spots.swap(i, j);
        }

        let specs = [
            ("Cipher A", Vec2::new(1.0, 1.0)),
            ("Cipher B", Vec2::new(2.0, 1.0)),
            ("Cipher C", Vec2::new(2.0, 2.0)), // Dependen linear dengan A!
            ("Cipher D", Vec2::new(1.0, -1.0)),
        ];
        self.ciphers = specs
            .iter()
            .enumerate()
            .map(|(idx, (label, vec))| CipherItem {
                id: idx,
                label: (*label).to_string(),
                vec: *vec,
                pos: spots[idx],
                collected: false,
            })
            .collect();

        self.wind_zones = vec![
            WindZone {
                id: 0,
                center: Vec2::new(17.5, 12.0),
                radius: 3.8,
                strength: 3.3,
            },
            WindZone {
                id: 1,
                center: Vec2::new(19.5, 23.0),
                radius: 4.2,
                strength: 3.5,
            },
            WindZone {
                id: 2,
                center: Vec2::new(30.5, 11.0),
                radius: 3.6,
                strength: 3.3,
            },
            WindZone {
                id: 3,
                center: Vec2::new(38.0, 25.0),
                radius: 3.6,
                strength: 3.3,
            },
        ];

        self.update_laser_endpoints();
    }

    fn update_laser_endpoints(&mut self) {
        for drone in &mut self.drones {
            let dir = Vec2::from_angle(drone.laser_angle);
            drone.laser_end = self.map.cast_laser(drone.pos, dir, drone.laser_range);
        }
        for laser in &mut self.lasers {
            let dir = Vec2::from_angle(laser.angle);
            laser.end = self.map.cast_laser(laser.origin, dir, laser.range);
        }
    }

    pub fn tick(
        &mut self,
        dt_raw: f32,
        move_x: f32,
        move_y: f32,
        sprint: bool,
        attack: bool,
        interact: bool,
    ) -> GameSnapshot {
        self.events.clear();
        let dt = dt_raw.clamp(0.0, 0.05);

        if self.phase != GamePhase::Playing {
            return self.snapshot();
        }

        self.elapsed_time += dt;

        // Timers
        if self.player.attack_cooldown > 0.0 {
            self.player.attack_cooldown = (self.player.attack_cooldown - dt).max(0.0);
        }
        if self.player.attack_timer > 0.0 {
            self.player.attack_timer = (self.player.attack_timer - dt).max(0.0);
        }
        if self.player.invuln_timer > 0.0 {
            self.player.invuln_timer = (self.player.invuln_timer - dt).max(0.0);
        }
        if self.boss.hit_flash > 0.0 {
            self.boss.hit_flash = (self.boss.hit_flash - dt).max(0.0);
        }

        self.step_player(dt, move_x, move_y, sprint);
        if self.phase != GamePhase::Playing {
            return self.snapshot();
        }

        self.update_checkpoint();
        self.step_drones_and_lasers(dt);
        self.step_boss(dt);

        if attack {
            self.perform_melee_attack();
        }
        if interact {
            self.perform_interact();
        }

        self.snapshot()
    }

    fn step_player(&mut self, dt: f32, move_x: f32, move_y: f32, sprint: bool) {
        let input = Vec2::new(move_x, move_y);
        let dir = input.normalize();
        let moving = dir.norm() > 0.1;

        if moving {
            self.player.facing = dir;
        }

        // Sistem Energi:
        // - Berlari (-5/detik) jika ada energi
        // - Berjalan tidak mengurangi energi
        // - Diam selama 5 detik (+2 energi)
        let can_sprint = sprint && moving && self.player.energy > 0.0;
        self.player.sprinting = can_sprint;

        if can_sprint {
            self.player.energy = (self.player.energy - SPRINT_ENERGY_COST * dt).max(0.0);
            self.player.idle_timer = 0.0;
        } else if moving {
            self.player.idle_timer = 0.0;
        } else if self.player.vel.norm() < 0.25 {
            self.player.idle_timer += dt;
            if self.player.idle_timer >= IDLE_REGEN_INTERVAL {
                self.player.idle_timer -= IDLE_REGEN_INTERVAL;
                if self.player.energy < self.player.max_energy {
                    self.player.energy =
                        (self.player.energy + IDLE_REGEN_AMOUNT).min(self.player.max_energy);
                    self.events.push("energy_regen".into());
                }
            }
        }

        let mut total_wind = Vec2::new(0.0, 0.0);
        for zone in &self.wind_zones {
            let to_hole = zone.center.sub(self.player.pos);
            let dist = to_hole.norm();
            if dist < zone.radius && dist > 1e-4 {
                let falloff = 1.0 - (dist / zone.radius) * 0.55;
                let pull = to_hole.normalize().scale(zone.strength * falloff);
                total_wind = total_wind.add(pull);
            }
        }
        self.player_wind = total_wind;

        let cur_tile = self.map.tile_at_pos(self.player.pos);
        self.player.on_oil = cur_tile == TileKind::Oil;

        let speed = if can_sprint { SPRINT_SPEED } else { WALK_SPEED };
        let slip_mult = if self.player.on_oil {
            OIL_SLIP_MULTIPLIER
        } else {
            1.0
        };
        let player_effort = dir.scale(speed * slip_mult);
        let target_vel = player_effort.add(total_wind);

        // Pada genangan oli, gesekan rendah sehingga robot meluncur cepat menggunakan interpolasi vektor
        let accel_rate = if self.player.on_oil { 2.4 } else { 22.0 };
        let blend = 1.0 - (-accel_rate * dt).exp();
        self.player.vel = self.player.vel.lerp(target_vel, blend);
        if !moving && !self.player.on_oil && total_wind.norm() < 0.05 && self.player.vel.norm() < 0.08 {
            self.player.vel = Vec2::new(0.0, 0.0);
        }

        let (next_pos, slid_vel, fell_into_void) =
            self.map
                .move_circle(self.player.pos, self.player.vel, PLAYER_RADIUS, dt);
        self.player.pos = next_pos;
        self.player.vel = slid_vel;

        if fell_into_void {
            self.player.hp = 0;
            self.phase = GamePhase::GameOver;
            self.death_reason = "Robot jatuh ke lubang luar angkasa!".into();
            self.status_message = self.death_reason.clone();
            self.events.push("void_fall".into());
        }
    }

    fn update_checkpoint(&mut self) {
        if self.player.checkpoint == Checkpoint::StartingBase
            && self.player.pos.x >= 43.0
            && self.player.pos.y >= 14.0
            && self.player.pos.y <= 20.5
        {
            self.player.checkpoint = Checkpoint::BossGate;
            self.status_message = "Checkpoint Boss Gate aktif!".into();
            self.events.push("checkpoint".into());
        }
    }

    fn apply_player_damage(&mut self, amount: i32, source: &str, event_name: &str) {
        if self.player.invuln_timer > 0.0 || self.phase != GamePhase::Playing {
            return;
        }
        self.player.hp = (self.player.hp - amount).max(0);
        self.damage_taken += amount;
        self.player.invuln_timer = 0.85;
        self.events.push(event_name.into());
        if self.player.hp == 0 {
            self.phase = GamePhase::GameOver;
            self.death_reason = format!("Robot hancur akibat {source}!");
            self.status_message = self.death_reason.clone();
            self.events.push("die".into());
        } else {
            self.status_message = format!("Terkena {source}! (-{amount} HP)");
        }
    }

    fn step_drones_and_lasers(&mut self, dt: f32) {
        let player_pos = self.player.pos;
        let mut laser_hit = false;

        for i in 0..self.drones.len() {
            let sees_player = trainer_can_see(
                self.drones[i].pos,
                self.drones[i].facing,
                player_pos,
                6.0,
                95.0,
            );

            self.drones[i].markov_timer -= dt;
            if self.drones[i].markov_timer <= 0.0 {
                self.drones[i].markov_timer = 1.8;
                let matrix = if sees_player {
                    ALERT_BIAS_TRANSITION
                } else {
                    DRONE_TRANSITION
                };
                let next_dist = advance(self.drones[i].markov_dist, matrix);
                let (state_idx, next_seed) = sample(next_dist, self.rng_seed);
                self.rng_seed = next_seed;
                self.drones[i].markov_dist = next_dist;
                self.drones[i].state = DroneState::from_index(state_idx);
            }

            let (move_speed, rot_mult) = match self.drones[i].state {
                DroneState::Patrol => (1.8, 1.0),
                DroneState::Suspicious => (2.3, 1.45),
                DroneState::Alert => (3.0, 2.0),
            };

            let target_wp = self.drones[i].waypoints[self.drones[i].wp_index];
            let to_wp = target_wp.sub(self.drones[i].pos);
            let dist = to_wp.norm();
            if dist < 0.15 {
                self.drones[i].wp_index =
                    (self.drones[i].wp_index + 1) % self.drones[i].waypoints.len();
            } else {
                let dir = to_wp.normalize();
                self.drones[i].facing = dir;
                self.drones[i].pos = self.drones[i].pos.add(dir.scale(move_speed * dt));
            }

            if self.drones[i].state == DroneState::Alert && sees_player {
                let to_player = player_pos.sub(self.drones[i].pos);
                let desired = to_player.y.atan2(to_player.x);
                let diff = (desired - self.drones[i].laser_angle + std::f32::consts::PI)
                    .rem_euclid(std::f32::consts::TAU)
                    - std::f32::consts::PI;
                self.drones[i].laser_angle += diff.clamp(-2.5 * dt, 2.5 * dt);
            } else {
                self.drones[i].laser_angle += self.drones[i].laser_speed * rot_mult * dt;
            }

            let ldir = Vec2::from_angle(self.drones[i].laser_angle);
            let lend = self
                .map
                .cast_laser(self.drones[i].pos, ldir, self.drones[i].laser_range);
            self.drones[i].laser_end = lend;

            if point_to_segment_distance(player_pos, self.drones[i].pos, lend)
                <= PLAYER_RADIUS + 0.08
            {
                laser_hit = true;
            }
        }

        for laser in &mut self.lasers {
            laser.angle += laser.angular_speed * dt;
            let ldir = Vec2::from_angle(laser.angle);
            laser.end = self.map.cast_laser(laser.origin, ldir, laser.range);
            if point_to_segment_distance(player_pos, laser.origin, laser.end)
                <= PLAYER_RADIUS + 0.08
            {
                laser_hit = true;
            }
        }

        if laser_hit {
            self.apply_player_damage(LASER_DAMAGE, "Laser Keamanan", "laser_hit");
        }
    }

    fn step_boss(&mut self, dt: f32) {
        if !self.boss.alive {
            return;
        }
        // Boss aktif setelah gerbang terbuka dan pemain masuk ke dekat arena
        if !self.map.gate_open || self.player.pos.x < 50.0 {
            return;
        }

        // Update Rantai Markov Boss
        self.boss.markov_timer -= dt;
        if self.boss.markov_timer <= 0.0 {
            self.boss.markov_timer = 1.6;
            let next_dist = advance(self.boss.markov_dist, DRONE_TRANSITION);
            let (idx, next_seed) = sample(next_dist, self.rng_seed);
            self.rng_seed = next_seed;
            self.boss.markov_dist = next_dist;
            self.boss.state = DroneState::from_index(idx);
        }

        let to_player = self.player.pos.sub(self.boss.pos);
        let dist = to_player.norm();
        if dist > 1e-4 {
            self.boss.facing = to_player.normalize();
        }

        let mut pending_damage: Option<(i32, &str, &str)> = None;

        match self.boss.attack_mode {
            BossAttackMode::Idle => {
                let speed = match self.boss.state {
                    DroneState::Patrol => 2.1,
                    DroneState::Suspicious => 2.7,
                    DroneState::Alert => 3.3,
                };
                if dist > 1.25 {
                    let desired = self.boss.facing.scale(speed);
                    let (next_p, slid_v, _) =
                        self.map.move_circle(self.boss.pos, desired, 0.55, dt);
                    self.boss.pos = next_p;
                    self.boss.vel = slid_v;
                }
                if dist <= 1.75 {
                    if self.boss.state == DroneState::Alert {
                        self.boss.attack_mode = BossAttackMode::HeavyTelegraph;
                        self.boss.attack_timer = 0.95;
                        self.boss.telegraph_pos = self.player.pos;
                        self.boss.telegraph_radius = 2.35;
                        self.events.push("boss_telegraph".into());
                    } else {
                        self.boss.attack_mode = BossAttackMode::LightWindup;
                        self.boss.attack_timer = 0.42;
                    }
                }
            }
            BossAttackMode::LightWindup => {
                self.boss.attack_timer -= dt;
                if self.boss.attack_timer <= 0.0 {
                    if self.player.pos.distance(self.boss.pos) <= 1.85 {
                        pending_damage =
                            Some((MONSTER_LIGHT_DAMAGE, "Serangan Ringan Monster", "boss_hit"));
                    }
                    self.boss.attack_mode = BossAttackMode::Cooldown;
                    self.boss.attack_timer = 0.85;
                }
            }
            BossAttackMode::HeavyTelegraph => {
                self.boss.attack_timer -= dt;
                if self.boss.attack_timer <= 0.0 {
                    if self.player.pos.distance(self.boss.telegraph_pos)
                        <= self.boss.telegraph_radius + PLAYER_RADIUS
                    {
                        pending_damage =
                            Some((MONSTER_HEAVY_DAMAGE, "Serangan Berat Monster", "boss_heavy"));
                    }
                    self.boss.attack_mode = BossAttackMode::Cooldown;
                    self.boss.attack_timer = 1.2;
                }
            }
            BossAttackMode::Cooldown => {
                self.boss.attack_timer -= dt;
                if self.boss.attack_timer <= 0.0 {
                    self.boss.attack_mode = BossAttackMode::Idle;
                }
            }
        }

        if let Some((dmg, src, ev)) = pending_damage {
            self.apply_player_damage(dmg, src, ev);
        }
    }

    pub fn perform_melee_attack(&mut self) -> bool {
        if self.phase != GamePhase::Playing || self.player.attack_cooldown > 0.0 {
            return false;
        }
        self.player.attack_cooldown = MELEE_COOLDOWN;
        self.player.attack_timer = MELEE_DURATION;
        self.events.push("slash".into());

        if self.boss.alive && self.map.gate_open {
            let to_boss = self.boss.pos.sub(self.player.pos);
            let dist = to_boss.norm();
            // Jangkauan melee 1 unit dari tepi hitbox (total pusat-ke-pusat <= 1.0 + 0.65)
            let edge_dist = (dist - 0.65).max(0.0);
            let facing_dot = if dist > 1e-4 {
                to_boss.normalize().dot(self.player.facing)
            } else {
                1.0
            };
            if edge_dist <= MELEE_RANGE && facing_dot >= -0.2 {
                self.boss.hp = (self.boss.hp - MELEE_DAMAGE).max(0);
                self.boss.hit_flash = 0.18;
                self.events.push("hit_boss".into());
                if self.boss.hp == 0 {
                    self.boss.alive = false;
                    self.status_message =
                        "Monster utama berhasil dikalahkan! Portal menuju Laboratorium B1 muncul di tempat monster jatuh. Dekati portal lalu tekan [E]!".into();
                    self.events.push("victory".into());
                    self.events.push("portal_open".into());
                } else {
                    self.status_message = format!(
                        "Serangan melee mengenai monster! (HP Monster: {}/{})",
                        self.boss.hp, self.boss.max_hp
                    );
                }
                return true;
            }
        }
        false
    }

    pub fn perform_interact(&mut self) {
        if self.phase != GamePhase::Playing {
            return;
        }

        // 1. Cek pengambilan item Cipher Vector terdekat
        for item in &mut self.ciphers {
            if !item.collected && item.pos.distance(self.player.pos) <= 1.55 {
                item.collected = true;
                self.status_message = format!(
                    "Berhasil mengambil {} = ({:.0}, {:.0})!",
                    item.label, item.vec.x, item.vec.y
                );
                self.events.push("pickup".into());
                return;
            }
        }

        // 2. Cek interaksi Terminal Komputer Utama / Konsol Gerbang Besi
        let near_terminal = self.player.pos.distance(TERMINAL_POS) <= 2.3;
        let near_gate_console = self.player.pos.distance(GATE_CONSOLE_POS) <= 2.3;
        if (near_terminal || near_gate_console) && !self.map.gate_open {
            let collected_count = self.ciphers.iter().filter(|c| c.collected).count();
            if collected_count < 2 {
                self.status_message =
                    "Butuh minimal 2 Cipher Vector dari Salvage Room untuk meretas komputer!".into();
                self.events.push("hack_need_ciphers".into());
            } else {
                self.events.push("open_hacking".into());
            }
            return;
        }

        // 3. Cek interaksi Portal menuju Laboratorium B1 setelah boss dikalahkan
        if !self.boss.alive && self.player.pos.distance(self.boss.pos) <= 2.2 {
            self.status_message = "Memasuki portal menuju Laboratorium B1...".into();
            self.events.push("enter_lab_portal".into());
        }
    }

    pub fn submit_hack(&mut self, idx_a: usize, idx_b: usize, w1: f32, w2: f32) -> HackValidation {
        self.events.clear();
        self.hack_attempts += 1;

        let Some(item_a) = self.ciphers.get(idx_a).filter(|c| c.collected) else {
            return HackValidation {
                valid: false,
                spans: false,
                determinant: 0.0,
                result: Vec2::new(0.0, 0.0),
                message: "Cipher pertama belum dipilih atau belum dimiliki.".into(),
            };
        };
        let Some(item_b) = self.ciphers.get(idx_b).filter(|c| c.collected) else {
            return HackValidation {
                valid: false,
                spans: false,
                determinant: 0.0,
                result: Vec2::new(0.0, 0.0),
                message: "Cipher kedua belum dipilih atau belum dimiliki.".into(),
            };
        };

        let check = validate_basis_hack(item_a.vec, item_b.vec, w1, w2, self.target_vector);
        if check.valid {
            self.map.gate_open = true;
            self.status_message = "Komputer berhasil diretas! Gerbang Besi menuju Boss Arena terbuka!".into();
            self.events.push("hack_ok".into());
            self.events.push("gate_open".into());
        } else {
            self.status_message = check.message.clone();
            self.events.push("hack_fail".into());
        }
        check
    }

    pub fn apply_saved_progress(&mut self, saved: SavedProgress) {
        for id in saved.collected_ciphers {
            if let Some(item) = self.ciphers.iter_mut().find(|c| c.id == id) {
                item.collected = true;
            }
        }
        self.map.gate_open = saved.gate_open || saved.boss_defeated;
        self.boss.alive = !saved.boss_defeated;
        self.boss.hp = if saved.boss_defeated {
            0
        } else {
            saved.boss_hp.clamp(1, self.boss.max_hp)
        };
        self.player.checkpoint = if saved.checkpoint == "boss_gate" || saved.boss_defeated {
            Checkpoint::BossGate
        } else {
            Checkpoint::StartingBase
        };
        if saved.elapsed_time.is_finite() && saved.elapsed_time >= 0.0 {
            self.elapsed_time = saved.elapsed_time;
        }
        if saved.damage_taken >= 0 {
            self.damage_taken = saved.damage_taken;
        }
        self.hack_attempts = saved.hack_attempts;

        if let (Some(x), Some(y)) = (saved.player_x, saved.player_y) {
            let pos = Vec2::new(x, y);
            let tile = self.map.tile_at_pos(pos);
            let walkable = !matches!(tile, TileKind::Wall | TileKind::Void)
                && !(tile == TileKind::Gate && !self.map.gate_open);
            if x.is_finite() && y.is_finite() && walkable {
                self.player.pos = pos;
            } else {
                self.player.pos = match self.player.checkpoint {
                    Checkpoint::StartingBase => STARTING_BASE_POS,
                    Checkpoint::BossGate => BOSS_GATE_CHECKPOINT_POS,
                };
            }
        } else {
            self.player.pos = match self.player.checkpoint {
                Checkpoint::StartingBase => STARTING_BASE_POS,
                Checkpoint::BossGate => BOSS_GATE_CHECKPOINT_POS,
            };
        }

        let collected = self.ciphers.iter().filter(|c| c.collected).count();
        self.status_message = if !self.boss.alive {
            "Progres dipulihkan: Monster sudah dikalahkan! Portal Laboratorium B1 siap dimasuki [E]."
                .into()
        } else if self.map.gate_open {
            "Progres dipulihkan: Gerbang Besi sudah terbuka! Lanjutkan ke Boss Arena.".into()
        } else if collected > 0 {
            format!("Progres dipulihkan: {collected}/4 Cipher Vector sudah tersimpan.")
        } else {
            "Jelajahi stasiun, hindari laser & lubang luar angkasa, kumpulkan Cipher Vector!".into()
        };
    }

    pub fn respawn_at_checkpoint(&mut self) -> GameSnapshot {
        self.events.clear();
        let spawn = match self.player.checkpoint {
            Checkpoint::StartingBase => STARTING_BASE_POS,
            Checkpoint::BossGate => BOSS_GATE_CHECKPOINT_POS,
        };
        self.player.pos = spawn;
        self.player.vel = Vec2::new(0.0, 0.0);
        self.player_wind = Vec2::new(0.0, 0.0);
        self.player.hp = self.player.max_hp;
        self.player.energy = self.player.max_energy;
        self.player.idle_timer = 0.0;
        self.player.invuln_timer = 1.2;
        self.player.attack_cooldown = 0.0;
        self.player.attack_timer = 0.0;
        self.phase = GamePhase::Playing;
        self.death_reason.clear();
        self.status_message = match self.player.checkpoint {
            Checkpoint::StartingBase => "Respawn di Starting Base.".into(),
            Checkpoint::BossGate => "Respawn di Checkpoint Boss Gate.".into(),
        };
        self.events.push("respawn".into());
        self.snapshot()
    }

    fn compute_nearby(&self) -> Option<NearbyPrompt> {
        for item in &self.ciphers {
            if !item.collected && item.pos.distance(self.player.pos) <= 1.55 {
                return Some(NearbyPrompt {
                    kind: "cipher".into(),
                    label: format!(
                        "[E] Ambil {} ({:.0}, {:.0})",
                        item.label, item.vec.x, item.vec.y
                    ),
                });
            }
        }
        if !self.map.gate_open
            && (self.player.pos.distance(TERMINAL_POS) <= 2.3
                || self.player.pos.distance(GATE_CONSOLE_POS) <= 2.3)
        {
            return Some(NearbyPrompt {
                kind: "terminal".into(),
                label: "[E] Retas Komputer Utama (Basis & Span)".into(),
            });
        }
        if !self.boss.alive && self.player.pos.distance(self.boss.pos) <= 2.2 {
            return Some(NearbyPrompt {
                kind: "portal".into(),
                label: "[E] Masuk Portal ke Laboratorium B1".into(),
            });
        }
        None
    }

    pub fn snapshot(&self) -> GameSnapshot {
        GameSnapshot {
            phase: self.phase,
            status_message: self.status_message.clone(),
            death_reason: self.death_reason.clone(),
            elapsed_time: self.elapsed_time,
            damage_taken: self.damage_taken,
            hack_attempts: self.hack_attempts,
            gate_open: self.map.gate_open,
            target_vector: self.target_vector,
            player: self.player.clone(),
            player_wind: self.player_wind,
            wind_zones: self.wind_zones.clone(),
            drones: self.drones.clone(),
            lasers: self.lasers.clone(),
            ciphers: self.ciphers.clone(),
            boss: self.boss.clone(),
            nearby: self.compute_nearby(),
            events: self.events.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn diagonal_movement_is_normalized_to_consistent_speed() {
        let mut engine = MechaEngine::new(42);
        let start = engine.player.pos;
        engine.tick(0.05, 1.0, 0.0, false, false, false);
        let dx_cardinal = engine.player.pos.sub(start).norm();

        let mut engine2 = MechaEngine::new(42);
        let start2 = engine2.player.pos;
        engine2.tick(0.05, 1.0, 1.0, false, false, false);
        let dx_diag = engine2.player.pos.sub(start2).norm();

        assert!(
            (dx_cardinal - dx_diag).abs() < 1e-4,
            "cardinal={dx_cardinal}, diag={dx_diag}"
        );
    }

    #[test]
    fn sprinting_drains_energy_and_idle_5s_regenerates_2() {
        let mut engine = MechaEngine::new(42);
        engine.tick(0.05, 1.0, 0.0, true, false, false);
        assert!(engine.player.energy < 100.0);

        engine.player.energy = 50.0;
        engine.player.vel = Vec2::new(0.0, 0.0);
        for _ in 0..100 {
            engine.tick(0.05, 0.0, 0.0, false, false, false);
        }
        assert!((engine.player.energy - 52.0).abs() < 1e-3);
    }

    #[test]
    fn laser_hit_reduces_hp_by_20() {
        let mut engine = MechaEngine::new(42);
        // Tempatkan robot tepat pada jalur laser drone 0
        let laser_pt = engine.drones[0].pos.lerp(engine.drones[0].laser_end, 0.5);
        engine.player.pos = laser_pt;
        engine.tick(0.016, 0.0, 0.0, false, false, false);
        assert_eq!(engine.player.hp, 80);
    }

    #[test]
    fn basis_hack_opens_gate_only_when_valid() {
        let mut engine = MechaEngine::new(42);
        engine.target_vector = Vec2::new(7.0, 5.0);
        for c in &mut engine.ciphers {
            c.collected = true;
        }
        // C = (2,2) dependen dengan A = (1,1)
        let bad_dep = engine.submit_hack(0, 2, 3.0, 2.0);
        assert!(!bad_dep.valid && !engine.map.gate_open);

        // A = (1,1), B = (2,1), bobot salah
        let bad_w = engine.submit_hack(0, 1, 1.0, 1.0);
        assert!(!bad_w.valid && !engine.map.gate_open);

        // Solusi benar: 3*(1,1) + 2*(2,1) = (7,5)
        let ok = engine.submit_hack(0, 1, 3.0, 2.0);
        assert!(ok.valid && engine.map.gate_open);
    }

    #[test]
    fn melee_attack_damages_boss_and_checkpoint_respawns_at_boss_gate() {
        let mut engine = MechaEngine::new(42);
        engine.map.gate_open = true;
        engine.player.pos = Vec2::new(55.4, 17.5);
        engine.player.facing = Vec2::new(1.0, 0.0);
        engine.update_checkpoint();
        // Simulasikan pernah melewati foyer boss gate
        engine.player.checkpoint = Checkpoint::BossGate;

        let initial_boss_hp = engine.boss.hp;
        assert!(engine.perform_melee_attack());
        assert_eq!(engine.boss.hp, initial_boss_hp - MELEE_DAMAGE);

        engine.player.hp = 0;
        engine.phase = GamePhase::GameOver;
        engine.respawn_at_checkpoint();
        assert_eq!(engine.phase, GamePhase::Playing);
        assert_eq!(engine.player.pos, BOSS_GATE_CHECKPOINT_POS);
        assert_eq!(engine.player.hp, 100);
    }

    #[test]
    fn void_wind_pulls_idle_player_and_player_can_resist_with_greater_effort() {
        let mut engine = MechaEngine::new(42);
        // Tempatkan robot di tepi zona hisap lubang (19.5, 23.0)
        let hole = Vec2::new(19.5, 23.0);
        engine.player.pos = Vec2::new(19.5, 20.5);
        let dist_before = engine.player.pos.distance(hole);

        // Diam -> angin menyeret robot mendekati lubang
        for _ in 0..5 {
            engine.tick(0.05, 0.0, 0.0, false, false, false);
        }
        let dist_after_idle = engine.player.pos.distance(hole);
        assert!(
            dist_after_idle < dist_before,
            "angin harus menarik pemain ke lubang: before={dist_before}, after={dist_after_idle}"
        );

        // Melawan arah angin dengan usaha lebih besar (berjalan/sprint menjauh ke atas)
        let pos_before_resist = engine.player.pos;
        let dist_before_resist = pos_before_resist.distance(hole);
        for _ in 0..10 {
            engine.tick(0.05, 0.0, -1.0, false, false, false);
        }
        let dist_after_resist = engine.player.pos.distance(hole);
        assert!(
            dist_after_resist > dist_before_resist,
            "pemain harus bisa melawan angin dengan usaha lebih besar: before={dist_before_resist}, after={dist_after_resist}"
        );
    }

    #[test]
    fn oil_tile_boosts_slip_speed_and_slides_with_momentum() {
        let mut engine = MechaEngine::new(42);
        // Tempatkan robot di genangan oli koridor kiri-atas (7.5, 10.5)
        engine.player.vel = Vec2::new(0.0, 5.0);
        for _ in 0..8 {
            engine.player.pos = Vec2::new(7.5, 10.5);
            engine.tick(0.05, 0.0, 1.0, false, false, false);
        }
        let speed_on_oil = engine.player.vel.norm();
        assert!(
            speed_on_oil > WALK_SPEED,
            "kecepatan di oli harus lebih cepat dari WALK_SPEED ({WALK_SPEED}): got {speed_on_oil}"
        );

        // Lepas tombol gerak -> robot tetap meluncur karena gesekan rendah (lerp)
        engine.player.pos = Vec2::new(7.5, 10.5);
        engine.tick(0.05, 0.0, 0.0, false, false, false);
        assert!(
            engine.player.vel.norm() > 4.5,
            "robot harus mempertahankan momentum luncur di atas oli: got {}",
            engine.player.vel.norm()
        );
    }
}
