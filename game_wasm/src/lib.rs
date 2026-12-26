pub mod basis;
pub mod engine;
pub mod entities;
pub mod lab_api;
pub mod linalg;
pub mod map;
pub mod markov;
pub mod matrix_lab;
pub mod tower;
pub mod tower_api;

pub use lab_api::{lab_check, lab_problem};
pub use tower_api::{tower_beam, tower_check, tower_problem};

use engine::MechaEngine;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct MechaGame {
    engine: MechaEngine,
}

#[wasm_bindgen]
impl MechaGame {
    #[wasm_bindgen(constructor)]
    pub fn new(seed: u32) -> Self {
        Self {
            engine: MechaEngine::new(seed),
        }
    }

    pub fn tick(
        &mut self,
        dt: f32,
        move_x: f32,
        move_y: f32,
        sprint: bool,
        attack: bool,
        interact: bool,
    ) -> String {
        let snap = self.engine.tick(dt, move_x, move_y, sprint, attack, interact);
        serde_json::to_string(&snap).expect("snapshot serializable")
    }

    pub fn submit_hack(&mut self, idx_a: usize, idx_b: usize, w1: f32, w2: f32) -> String {
        let result = self.engine.submit_hack(idx_a, idx_b, w1, w2);
        serde_json::to_string(&result).expect("hack result serializable")
    }

    pub fn respawn(&mut self) -> String {
        let snap = self.engine.respawn_at_checkpoint();
        serde_json::to_string(&snap).expect("snapshot serializable")
    }

    pub fn reset(&mut self, seed: u32) -> String {
        self.engine = MechaEngine::new(seed);
        self.snapshot()
    }

    pub fn apply_progress(&mut self, progress_json: &str) -> String {
        if let Ok(saved) = serde_json::from_str::<engine::SavedProgress>(progress_json) {
            self.engine.apply_saved_progress(saved);
        }
        self.snapshot()
    }

    pub fn get_map_ascii(&self) -> String {
        serde_json::to_string(&self.engine.map.export_ascii()).expect("map serializable")
    }

    pub fn snapshot(&self) -> String {
        serde_json::to_string(&self.engine.snapshot()).expect("snapshot serializable")
    }
}
