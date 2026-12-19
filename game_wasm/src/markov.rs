use serde::Serialize;

pub type Distribution<const N: usize = 2> = [f64; N];
pub type Transition<const N: usize = 2> = [Distribution<N>; N];

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum DroneState {
    Patrol = 0,
    Suspicious = 1,
    Alert = 2,
}

impl DroneState {
    pub fn from_index(idx: usize) -> Self {
        match idx {
            1 => Self::Suspicious,
            2 => Self::Alert,
            _ => Self::Patrol,
        }
    }
}

/// Matriks transisi 3-keadaan (Patrol, Suspicious, Alert) untuk drone & boss AI.
/// Kolom i menyatakan distribusi probabilitas dari keadaan i ke keadaan tujuan.
pub const DRONE_TRANSITION: Transition<3> = [
    [0.7, 0.2, 0.1],
    [0.2, 0.6, 0.2],
    [0.1, 0.2, 0.7],
];

/// Matriks transisi saat sensor mendeteksi ancaman (menaikkan peluang menuju Alert).
pub const ALERT_BIAS_TRANSITION: Transition<3> = [
    [0.3, 0.1, 0.05],
    [0.4, 0.4, 0.15],
    [0.3, 0.5, 0.80],
];

/// Multiply a column-stochastic transition matrix by a column distribution.
/// Entry [destination][source] is the probability of moving from source to destination.
pub fn advance<const N: usize>(
    distribution: Distribution<N>,
    transition: Transition<N>,
) -> Distribution<N> {
    let mut result = [0.0; N];
    for destination in 0..N {
        for source in 0..N {
            result[destination] += transition[destination][source] * distribution[source];
        }
    }
    result
}

/// Find the stationary distribution of a two-state chain by solving Pπ = π.
/// A chain with two absorbing states keeps the uniform starting distribution.
pub fn stationary(transition: Transition) -> Distribution {
    let into_first = transition[0][1];
    let into_second = transition[1][0];
    let total = into_first + into_second;
    if total <= 1e-15 {
        return [0.5, 0.5];
    }
    [into_first / total, into_second / total]
}

/// Sample a state and return the updated RNG seed along with the state index.
/// The wrapping arithmetic makes the same seed reproducible on native and WASM.
pub fn sample<const N: usize>(distribution: Distribution<N>, seed: u32) -> (usize, u32) {
    assert!(N > 0, "sampling requires a nonempty distribution");
    let next_seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
    let draw = f64::from(next_seed) / 4_294_967_296.0;
    let mut cumulative = 0.0;
    for (state, probability) in distribution.into_iter().enumerate() {
        cumulative += probability;
        if draw < cumulative {
            return (state, next_seed);
        }
    }
    // A normalized distribution can sum to slightly less than 1 after rounding.
    (N - 1, next_seed)
}

#[cfg(test)]
mod tests {
    use super::*;

    const CLASSROOM: Transition = [[0.8, 0.3], [0.2, 0.7]];
    // Source 0 transitions to (0.8, 0.2) and source 1 to (0.6, 0.4).
    const REFERENCE: Transition = [[0.8, 0.6], [0.2, 0.4]];

    fn assert_distribution(actual: Distribution, expected: Distribution) {
        for (actual, expected) in actual.into_iter().zip(expected) {
            assert!((actual - expected).abs() < 1e-12, "{actual} vs {expected}");
        }
    }

    #[test]
    fn advances_reference_distribution() {
        assert_distribution(advance([1.0, 0.0], REFERENCE), [0.8, 0.2]);
        assert_distribution(advance([0.8, 0.2], REFERENCE), [0.76, 0.24]);
        assert_distribution(advance([0.8, 0.2], CLASSROOM), [0.7, 0.3]);
    }

    #[test]
    fn reference_stationary_distribution_is_a_fixed_point() {
        let distribution = stationary(REFERENCE);
        assert_distribution(distribution, [0.75, 0.25]);
        assert_distribution(advance(distribution, REFERENCE), distribution);
        let distribution = stationary(CLASSROOM);
        assert_distribution(distribution, [0.6, 0.4]);
        assert_distribution(advance(distribution, CLASSROOM), distribution);
    }

    #[test]
    fn handles_absorbing_periodic_and_slow_chains() {
        assert_distribution(stationary([[1.0, 0.5], [0.0, 0.5]]), [1.0, 0.0]);
        assert_distribution(
            stationary([[1.0 - 1e-8, 3e-8], [1e-8, 1.0 - 3e-8]]),
            [0.75, 0.25],
        );
        assert_eq!(stationary([[1.0, 0.0], [0.0, 1.0]]), [0.5, 0.5]);
        assert_eq!(stationary([[0.0, 1.0], [1.0, 0.0]]), [0.5, 0.5]);
    }

    #[test]
    fn sampling_uses_the_distribution_and_threads_the_seed() {
        assert_eq!(sample([0.2, 0.8], 0), (1, 1_013_904_223));
        assert_eq!(sample([0.8, 0.2], 0), (0, 1_013_904_223));
        let (_, seed) = sample([0.0, 1.0], 0);
        assert_eq!(sample([1.0, 0.0], seed), (0, 1_196_435_762));
    }

    #[test]
    fn drone_three_state_chain_converges_and_samples() {
        let mut dist = [1.0, 0.0, 0.0];
        let step1 = advance(dist, DRONE_TRANSITION);
        assert!((step1[0] - 0.7).abs() < 1e-12);
        assert!((step1[1] - 0.2).abs() < 1e-12);
        assert!((step1[2] - 0.1).abs() < 1e-12);

        for _ in 0..80 {
            dist = advance(dist, DRONE_TRANSITION);
        }
        for p in dist {
            assert!((p - 1.0 / 3.0).abs() < 1e-6);
        }

        let mut counts = [0usize; 3];
        let mut seed = 12345u32;
        for _ in 0..3000 {
            let (s, next) = sample(dist, seed);
            seed = next;
            counts[s] += 1;
        }
        assert!(counts[0] > 800 && counts[1] > 800 && counts[2] > 800);
    }
}
