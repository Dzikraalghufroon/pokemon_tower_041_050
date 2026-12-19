use serde::{Deserialize, Serialize};
use std::f32::consts::PI;

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub struct Vec2 {
    pub x: f32,
    pub y: f32,
}

impl Vec2 {
    pub fn new(x: f32, y: f32) -> Self {
        Self { x, y }
    }

    pub fn add(self, o: Vec2) -> Vec2 {
        Vec2::new(self.x + o.x, self.y + o.y)
    }

    pub fn sub(self, o: Vec2) -> Vec2 {
        Vec2::new(self.x - o.x, self.y - o.y)
    }

    pub fn scale(self, s: f32) -> Vec2 {
        Vec2::new(self.x * s, self.y * s)
    }

    pub fn from_angle(angle: f32) -> Vec2 {
        Vec2::new(angle.cos(), angle.sin())
    }

    pub fn distance(self, other: Vec2) -> f32 {
        self.sub(other).norm()
    }

    pub fn lerp(self, other: Vec2, t: f32) -> Vec2 {
        let clamped = t.clamp(0.0, 1.0);
        Vec2::new(
            self.x + (other.x - self.x) * clamped,
            self.y + (other.y - self.y) * clamped,
        )
    }

    /// TUGAS 1 (Bab 3.2): Hitung hasil kali titik `u . v`.
    pub fn dot(self, other: Vec2) -> f32 {
        self.x * other.x + self.y * other.y
    }

    /// TUGAS 2 (Bab 3.2): Hitung norma Euclidean (panjang vektor) `||v||`.
    pub fn norm(self) -> f32 {
        self.dot(self).sqrt()
    }

    /// TUGAS 3 (Bab 3.2): Normalisasi vektor (kembalikan `(0, 0)` jika normanya kurang dari `1e-6`).
    pub fn normalize(self) -> Vec2 {
        let norm = self.norm();
        if norm < 1e-6 {
            Vec2::new(0.0, 0.0)
        } else {
            self.scale(1.0 / norm)
        }
    }

    /// TUGAS 4 (Bab 3.3): Proyeksikan vektor `u` (`self`) secara ortogonal pada vektor `a`.
    /// Rumus `proj_a(u) = ((u . a) / (a . a)) * a`
    /// Kembalikan `(0, 0)` jika `a . a` kurang dari `1e-12` untuk menghindari pembagian dengan nol.
    pub fn project_onto(self, a: Vec2) -> Vec2 {
        let denom = a.dot(a);
        if denom < 1e-12 {
            return Vec2::new(0.0, 0.0);
        }
        a.scale(self.dot(a) / denom)
    }

    /// TUGAS 5 (Bab 3.3): Hitung kecepatan luncur dengan mengurangi komponen yang sejajar dengan vektor normal dinding.
    /// Rumus `v_slide = v - proj_normal(v)`
    pub fn slide_along_wall(self, wall_normal: Vec2) -> Vec2 {
        self.sub(self.project_onto(wall_normal))
    }
}

/// TUGAS 6 (Bab 3.2): Deteksi pemain dalam jangkauan dan sudut pandang Trainer.
/// Kembalikan `true` jika jarak ke pemain tidak melebihi `range` dan sudut antara arah
/// hadap Trainer dan arah ke pemain tidak melebihi `fov_degrees / 2`.
pub fn trainer_can_see(
    trainer_pos: Vec2,
    trainer_dir: Vec2,
    player_pos: Vec2,
    range: f32,
    fov_degrees: f32,
) -> bool {
    let to_player = player_pos.sub(trainer_pos);
    let dist = to_player.norm();
    if dist > range {
        return false;
    }
    if dist < 1e-6 {
        return true;
    }
    let d_dir = to_player.normalize();
    let f_dir = trainer_dir.normalize();
    let cos_theta = d_dir.dot(f_dir);
    let cos_half_fov = (fov_degrees * 0.5 * PI / 180.0).cos();
    cos_theta >= cos_half_fov
}

/// Jarak terpendek dari titik `p` ke segmen garis `[a, b]` menggunakan proyeksi vektor.
pub fn point_to_segment_distance(p: Vec2, a: Vec2, b: Vec2) -> f32 {
    let ab = b.sub(a);
    let len_sq = ab.dot(ab);
    if len_sq < 1e-12 {
        return p.distance(a);
    }
    let t = (p.sub(a).dot(ab) / len_sq).clamp(0.0, 1.0);
    let closest = a.add(ab.scale(t));
    p.distance(closest)
}

// ==========================================
// UJI UNIT (Jalankan cargo test)
// ==========================================
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_dot_and_norm() {
        let u = Vec2::new(3.0, 4.0);
        let v = Vec2::new(-4.0, 3.0);
        assert!((u.norm() - 5.0).abs() < 1e-4);
        assert!(u.dot(v).abs() < 1e-4); // Ortogonal
        assert_eq!(Vec2::new(0.0, 0.0).normalize(), Vec2::new(0.0, 0.0));
    }

    #[test]
    fn test_projection_and_slide() {
        let vel = Vec2::new(2.0, 3.0);
        let wall_normal = Vec2::new(1.0, 0.0);
        let proj = vel.project_onto(wall_normal);
        assert!((proj.x - 2.0).abs() < 1e-4 && proj.y.abs() < 1e-4);

        let slide = vel.slide_along_wall(wall_normal);
        assert!(slide.x.abs() < 1e-4 && (slide.y - 3.0).abs() < 1e-4);
        assert_eq!(vel.project_onto(Vec2::new(0.0, 0.0)), Vec2::new(0.0, 0.0));
    }

    #[test]
    fn test_trainer_los() {
        let t_pos = Vec2::new(100.0, 100.0);
        let t_dir = Vec2::new(-1.0, 0.0); // Menghadap kiri
        assert!(trainer_can_see(t_pos, t_dir, Vec2::new(60.0, 100.0), 70.0, 60.0));
        assert!(!trainer_can_see(t_pos, t_dir, Vec2::new(140.0, 100.0), 70.0, 60.0)); // Di belakang
        assert!(!trainer_can_see(t_pos, t_dir, Vec2::new(20.0, 100.0), 70.0, 60.0)); // Terlalu jauh
        assert!(!trainer_can_see(t_pos, t_dir, Vec2::new(100.0, 60.0), 70.0, 60.0)); // Di luar FOV
    }

    #[test]
    fn test_laser_vector_and_segment_distance() {
        let dir = Vec2::from_angle(0.0);
        assert!((dir.x - 1.0).abs() < 1e-5 && dir.y.abs() < 1e-5);
        let a = Vec2::new(0.0, 0.0);
        let b = Vec2::new(10.0, 0.0);
        assert!((point_to_segment_distance(Vec2::new(5.0, 2.0), a, b) - 2.0).abs() < 1e-5);
        assert!((point_to_segment_distance(Vec2::new(13.0, 4.0), a, b) - 5.0).abs() < 1e-5);
    }
}
