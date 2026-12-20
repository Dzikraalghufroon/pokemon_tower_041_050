pub const EPS: f64 = 1e-6;

#[derive(Clone, Debug, PartialEq)]
pub struct Matrix {
    pub rows: usize,
    pub cols: usize,
    pub data: Vec<f64>,
}
#[derive(Clone, Debug, PartialEq)]
pub enum NonHomogenSolution {
    Unique(Vec<f64>),
    Infinite,
    Inconsistent,
}
#[derive(Clone, Debug, PartialEq)]
pub enum HomogenSolution {
    TrivialOnly,
    NonTrivial(Vec<f64>),
}

impl Matrix {
    pub fn new(rows: usize, cols: usize, data: Vec<f64>) -> Self {
        assert_eq!(rows.checked_mul(cols), Some(data.len()));
        Self { rows, cols, data }
    }
    pub fn get(&self, row: usize, col: usize) -> f64 {
        assert!(row < self.rows && col < self.cols);
        self.data[row * self.cols + col]
    }
    pub fn set(&mut self, row: usize, col: usize, value: f64) {
        assert!(row < self.rows && col < self.cols);
        self.data[row * self.cols + col] = value;
    }
    pub fn multiply(&self, _rhs: &Matrix) -> Option<Matrix> {
        todo!("Periksa dimensi dan hitung hasil perkalian matriks.")
    }
    pub fn transpose(&self) -> Matrix {
        todo!("Tukarkan baris dengan kolom.")
    }
    pub fn det_obe(&self) -> Option<f64> {
        todo!("Gunakan OBE dan perhitungkan pertukaran baris.")
    }
    pub fn inverse_gauss_jordan(&self) -> Option<Matrix> {
        todo!("Gunakan eliminasi Gauss-Jordan. Periksa singularitas.")
    }
    pub fn rank_and_nullity(&self) -> (usize, usize) {
        let rank = rref(self).1.len();
        (rank, self.cols - rank)
    }
}

fn rref(matrix: &Matrix) -> (Matrix, Vec<usize>) {
    let mut m = matrix.clone();
    let mut pivots = Vec::new();
    let mut row = 0;
    for col in 0..m.cols {
        if row >= m.rows {
            break;
        }
        let mut best = row;
        for r in row + 1..m.rows {
            if m.get(r, col).abs() > m.get(best, col).abs() {
                best = r;
            }
        }
        if m.get(best, col).abs() <= EPS {
            continue;
        }
        if best != row {
            for c in 0..m.cols {
                let tmp = m.get(row, c);
                m.set(row, c, m.get(best, c));
                m.set(best, c, tmp);
            }
        }
        let pivot = m.get(row, col);
        for c in 0..m.cols {
            m.set(row, c, m.get(row, c) / pivot);
        }
        for r in 0..m.rows {
            if r != row {
                let factor = m.get(r, col);
                if factor.abs() > EPS {
                    for c in 0..m.cols {
                        m.set(r, c, m.get(r, c) - factor * m.get(row, c));
                    }
                }
            }
        }
        pivots.push(col);
        row += 1;
    }
    (m, pivots)
}

pub fn solve_spl_non_homogen(a: &Matrix, b: &[f64]) -> NonHomogenSolution {
    if b.len() != a.rows {
        return NonHomogenSolution::Inconsistent;
    }
    let mut data = Vec::with_capacity(a.rows * (a.cols + 1));
    for r in 0..a.rows {
        for c in 0..a.cols {
            data.push(a.get(r, c));
        }
        data.push(b[r]);
    }
    let (reduced, pivots) = rref(&Matrix::new(a.rows, a.cols + 1, data));
    for r in 0..reduced.rows {
        let zero_row = (0..a.cols).all(|c| reduced.get(r, c).abs() <= EPS);
        if zero_row && reduced.get(r, a.cols).abs() > EPS {
            return NonHomogenSolution::Inconsistent;
        }
    }
    if pivots.len() < a.cols {
        return NonHomogenSolution::Infinite;
    }
    let mut x = vec![0.0; a.cols];
    for (i, &col) in pivots.iter().enumerate() {
        x[col] = reduced.get(i, a.cols);
    }
    NonHomogenSolution::Unique(x)
}
pub fn solve_spl_homogen(a: &Matrix) -> HomogenSolution {
    let (reduced, pivots) = rref(a);
    if pivots.len() == a.cols {
        return HomogenSolution::TrivialOnly;
    }
    let free = (0..a.cols)
        .find(|c| !pivots.contains(c))
        .expect("free column exists when rank < cols");
    let mut v = vec![0.0; a.cols];
    v[free] = 1.0;
    for (i, &col) in pivots.iter().enumerate() {
        v[col] = -reduced.get(i, free);
    }
    HomogenSolution::NonTrivial(v)
}
pub fn cross_product_3d(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

#[cfg(test)]
mod tests;
