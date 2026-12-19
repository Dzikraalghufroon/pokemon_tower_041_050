use crate::linalg::Vec2;
use serde::Serialize;

/// Matriks 2×2 dengan vektor a dan b sebagai kolom.
pub fn determinant(a: Vec2, b: Vec2) -> f32 {
    a.x * b.y - a.y * b.x
}

/// Dua kolom membentang R² jika determinannya tidak mendekati nol.
pub fn spans_plane(a: Vec2, b: Vec2) -> bool {
    determinant(a, b).abs() > 1e-6
}

/// Koordinat target dalam basis terurut (a, b).
pub fn coordinates_in_basis(a: Vec2, b: Vec2, target: Vec2) -> Option<Vec2> {
    let det = determinant(a, b);
    if det.abs() <= 1e-6 {
        return None;
    }
    let c1 = (target.x * b.y - target.y * b.x) / det;
    let c2 = (a.x * target.y - a.y * target.x) / det;
    Some(Vec2::new(c1, c2))
}

/// Kombinasi linear `w1 * a + w2 * b`.
pub fn linear_combination(a: Vec2, b: Vec2, w1: f32, w2: f32) -> Vec2 {
    a.scale(w1).add(b.scale(w2))
}

#[derive(Debug, Clone, Serialize)]
pub struct HackValidation {
    pub valid: bool,
    pub spans: bool,
    pub determinant: f32,
    pub result: Vec2,
    pub message: String,
}

/// Memvalidasi apakah pasangan `(a, b)` bebas linear (membentang R²) dan
/// `w1 * a + w2 * b` sama dengan `target`.
pub fn validate_basis_hack(
    a: Vec2,
    b: Vec2,
    w1: f32,
    w2: f32,
    target: Vec2,
) -> HackValidation {
    let det = determinant(a, b);
    let spans = det.abs() > 1e-6;
    let result = linear_combination(a, b, w1, w2);
    if !spans {
        return HackValidation {
            valid: false,
            spans: false,
            determinant: det,
            result,
            message: "Cipher tidak bebas linear (det = 0). Tidak membentuk basis R²!".into(),
        };
    }
    let err = result.distance(target);
    let valid = err <= 1e-3;
    let message = if valid {
        "Akses diterima! Kombinasi linear tepat. Gerbang Besi terbuka.".into()
    } else {
        format!(
            "Hasil ({:.2}, {:.2}) belum mencapai Target ({:.0}, {:.0}).",
            result.x, result.y, target.x, target.y
        )
    };
    HackValidation {
        valid,
        spans,
        determinant: det,
        result,
        message,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dependent_vectors_do_not_span_the_plane() {
        let a = Vec2::new(2.0, -1.0);
        let b = Vec2::new(6.0, -3.0);
        assert_eq!(determinant(a, b), 0.0);
        assert!(!spans_plane(a, b));
        assert_eq!(coordinates_in_basis(a, b, Vec2::new(5.0, 1.0)), None);
        assert!(!spans_plane(Vec2::new(1.0, 0.0), Vec2::new(1.0, 5e-7)));
    }

    #[test]
    fn coordinates_follow_the_column_order() {
        let a = Vec2::new(2.0, 1.0);
        let b = Vec2::new(3.0, 2.0);
        let target = Vec2::new(5.0, 1.0);
        assert_eq!(determinant(a, b), 1.0);
        assert!(spans_plane(a, b));
        assert_eq!(
            coordinates_in_basis(a, b, target),
            Some(Vec2::new(7.0, -3.0))
        );
        assert_eq!(
            coordinates_in_basis(b, a, target),
            Some(Vec2::new(-3.0, 7.0))
        );
        assert_eq!(
            coordinates_in_basis(
                Vec2::new(2.0, 0.0),
                Vec2::new(0.0, 4.0),
                Vec2::new(1.0, -3.0)
            ),
            Some(Vec2::new(0.5, -0.75)),
        );
    }

    #[test]
    fn validates_mecha_salvager_hack_puzzle() {
        let a = Vec2::new(1.0, 1.0);
        let b = Vec2::new(2.0, 1.0);
        let c = Vec2::new(2.0, 2.0);
        let target = Vec2::new(7.0, 5.0);

        let dep = validate_basis_hack(a, c, 3.0, 2.0, target);
        assert!(!dep.spans && !dep.valid);

        let wrong = validate_basis_hack(a, b, 2.0, 2.0, target);
        assert!(wrong.spans && !wrong.valid);

        let ok = validate_basis_hack(a, b, 3.0, 2.0, target);
        assert!(ok.spans && ok.valid);
    }
}
