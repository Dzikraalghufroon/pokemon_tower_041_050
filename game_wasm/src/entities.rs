use crate::linalg::Vec2;
use crate::markov::{Distribution, DroneState};
use serde::Serialize;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Checkpoint {
    StartingBase,
    BossGate,
}

#[derive(Clone, Debug, Serialize)]
pub struct Player {
    pub pos: Vec2,
    pub vel: Vec2,
    pub facing: Vec2,
    pub hp: i32,
    pub max_hp: i32,
    pub energy: f32,
    pub max_energy: f32,
    pub idle_timer: f32,
    pub attack_cooldown: f32,
    pub attack_timer: f32,
    pub invuln_timer: f32,
    pub checkpoint: Checkpoint,
    pub on_oil: bool,
    pub sprinting: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct Drone {
    pub id: usize,
    pub name: String,
    pub pos: Vec2,
    pub facing: Vec2,
    pub waypoints: Vec<Vec2>,
    pub wp_index: usize,
    pub laser_angle: f32,
    pub laser_speed: f32,
    pub laser_range: f32,
    pub laser_end: Vec2,
    pub markov_dist: Distribution<3>,
    pub state: DroneState,
    pub markov_timer: f32,
}

#[derive(Clone, Debug, Serialize)]
pub struct StaticLaser {
    pub id: usize,
    pub origin: Vec2,
    pub angle: f32,
    pub angular_speed: f32,
    pub range: f32,
    pub end: Vec2,
}

#[derive(Clone, Debug, Serialize)]
pub struct CipherItem {
    pub id: usize,
    pub label: String,
    pub vec: Vec2,
    pub pos: Vec2,
    pub collected: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum BossAttackMode {
    Idle,
    LightWindup,
    HeavyTelegraph,
    Cooldown,
}

#[derive(Clone, Debug, Serialize)]
pub struct Boss {
    pub pos: Vec2,
    pub vel: Vec2,
    pub facing: Vec2,
    pub hp: i32,
    pub max_hp: i32,
    pub state: DroneState,
    pub markov_dist: Distribution<3>,
    pub markov_timer: f32,
    pub attack_mode: BossAttackMode,
    pub attack_timer: f32,
    pub telegraph_pos: Vec2,
    pub telegraph_radius: f32,
    pub hit_flash: f32,
    pub alive: bool,
}
