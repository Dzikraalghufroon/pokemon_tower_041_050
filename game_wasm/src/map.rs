use crate::linalg::Vec2;
use serde::Serialize;

pub const MAP_COLS: usize = 64;
pub const MAP_ROWS: usize = 36;

pub const STARTING_BASE_POS: Vec2 = Vec2 { x: 4.5, y: 17.5 };
pub const BOSS_GATE_CHECKPOINT_POS: Vec2 = Vec2 { x: 45.5, y: 17.5 };
pub const TERMINAL_POS: Vec2 = Vec2 { x: 45.5, y: 5.5 };
pub const GATE_CONSOLE_POS: Vec2 = Vec2 { x: 48.5, y: 15.5 };

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum TileKind {
    Void,
    Wall,
    Floor,
    Oil,
    Gate,
}

const RAW_MAP: [&str; MAP_ROWS] = [
    "                                                                ",
    "                                #####                           ",
    "            ################    #...#                           ",
    "    #########..#..#..#..#..#    #...#    ##########             ",
    "    #########..#..#..#..#..#    #...#    ##########             ",
    "    #......###.##.##.##.##.#######.#######.......##             ",
    "    #..............~~~~....######..#####.#.......###            ",
    "    #..............~~~~....#............##..##...#.#            ",
    "    ###....###.##~##.##.##..~~~~........##..##.....#            ",
    "    ###~~####..#~~#..#..#...~~~~........##.......#.#            ",
    "      #~~##################.#    ....  ###.......###            ",
    "  #####~~#######   ##########    #..#   #####..####             ",
    "  #...#..#..#...   #...##########..#######  #..#     ########   ",
    "  #.........###.   #...##...~~........##.####..#### #........#  ",
    "  #...#..#.##...#......#...~~###...##....##.....####.........## ",
    "#######..#####.#.......#.....###...##....##.......#...........# ",
    "###..................##.......~~~~.##.............G...........# ",
    "###.............................##.........~~.....G...........# ",
    "###.............~~~~............##.........~~.....G...........# ",
    "#######..####....~~~................###..##~~.....#...........# ",
    "  #####..######........#...##.......###..##.....####..........# ",
    "  #...#..#..#..........#....###..........####..######........## ",
    "  #...#.....###.       #.....##.......##.#  #..#    #........#  ",
    "  #....~~#..#...       #.................#  #..#     ########   ",
    "  #####~~#######       ##########..##########..###              ",
    "    ###~~####################    #..#   ##.......#              ",
    "    ###..####..#~~#..#..#..#.......~~~..##.......#              ",
    "    ###..#####.#~~#..#..#...........~~~.##.......#              ",
    "    #......###.##.#..##.##..........~~~~##.......#              ",
    "    #..............~~~~....#............##.......#              ",
    "    #..............~~~~....#............##.......#              ",
    "    #####..###.##.##.##.##.#  ###..#######.......#              ",
    "    #########..#..#..#..#..#  #.....#    #########              ",
    "            ################  #.....#                           ",
    "                              #######                           ",
    "                                                                ",
];

pub struct StationMap {
    tiles: [[TileKind; MAP_COLS]; MAP_ROWS],
    pub gate_open: bool,
}

impl StationMap {
    pub fn new() -> Self {
        let mut tiles = [[TileKind::Void; MAP_COLS]; MAP_ROWS];
        for (r, row_str) in RAW_MAP.iter().enumerate() {
            for (c, ch) in row_str.chars().take(MAP_COLS).enumerate() {
                tiles[r][c] = match ch {
                    '#' => TileKind::Wall,
                    '.' => TileKind::Floor,
                    '~' => TileKind::Oil,
                    'G' => TileKind::Gate,
                    _ => TileKind::Void,
                };
            }
        }
        Self {
            tiles,
            gate_open: false,
        }
    }

    pub fn tile_at(&self, col: isize, row: isize) -> TileKind {
        if col < 0 || row < 0 || col >= MAP_COLS as isize || row >= MAP_ROWS as isize {
            return TileKind::Void;
        }
        self.tiles[row as usize][col as usize]
    }

    pub fn tile_at_pos(&self, pos: Vec2) -> TileKind {
        self.tile_at(pos.x.floor() as isize, pos.y.floor() as isize)
    }

    pub fn is_solid(&self, col: isize, row: isize) -> bool {
        match self.tile_at(col, row) {
            TileKind::Wall => true,
            TileKind::Gate => !self.gate_open,
            _ => false,
        }
    }

    /// Gerakkan lingkaran berjari-jari `radius` dengan proyeksi vektor terhadap dinding
    /// (`Vec2::slide_along_wall`) dan kembalikan posisi baru, kecepatan terslide, serta status apakah masuk ke `Void`.
    pub fn move_circle(
        &self,
        pos: Vec2,
        vel: Vec2,
        radius: f32,
        dt: f32,
    ) -> (Vec2, Vec2, bool) {
        let mut cur_pos = pos.add(vel.scale(dt));
        let mut cur_vel = vel;

        for _ in 0..3 {
            let min_c = (cur_pos.x - radius - 1.0).floor() as isize;
            let max_c = (cur_pos.x + radius + 1.0).floor() as isize;
            let min_r = (cur_pos.y - radius - 1.0).floor() as isize;
            let max_r = (cur_pos.y + radius + 1.0).floor() as isize;

            // Kumpulkan tile solid terdekat terlebih dahulu agar tepi lurus diselesaikan sebelum sudut (cegah snagging)
            let mut candidates = Vec::new();
            for r in min_r..=max_r {
                for c in min_c..=max_c {
                    if !self.is_solid(c, r) {
                        continue;
                    }
                    let rx0 = c as f32;
                    let ry0 = r as f32;
                    let closest_x = cur_pos.x.clamp(rx0, rx0 + 1.0);
                    let closest_y = cur_pos.y.clamp(ry0, ry0 + 1.0);
                    let dx = cur_pos.x - closest_x;
                    let dy = cur_pos.y - closest_y;
                    let dist_sq = dx * dx + dy * dy;
                    if dist_sq < radius * radius {
                        candidates.push((dist_sq, c, r));
                    }
                }
            }
            candidates.sort_by(|a, b| a.0.total_cmp(&b.0));

            for (_, c, r) in candidates {
                let rx0 = c as f32;
                let ry0 = r as f32;
                let rx1 = rx0 + 1.0;
                let ry1 = ry0 + 1.0;

                let closest_x = cur_pos.x.clamp(rx0, rx1);
                let closest_y = cur_pos.y.clamp(ry0, ry1);
                let diff = Vec2::new(cur_pos.x - closest_x, cur_pos.y - closest_y);
                let dist = diff.norm();

                if dist < radius {
                    let (normal, push) = if dist > 1e-5 {
                        (diff.scale(1.0 / dist), radius - dist)
                    } else {
                        // Pusat di dalam AABB: dorong penuh ke sisi luar + radius.
                        let dx_left = (cur_pos.x - rx0).abs();
                        let dx_right = (rx1 - cur_pos.x).abs();
                        let dy_top = (cur_pos.y - ry0).abs();
                        let dy_bot = (ry1 - cur_pos.y).abs();
                        let min_d = dx_left.min(dx_right).min(dy_top).min(dy_bot);
                        if min_d == dx_left {
                            (Vec2::new(-1.0, 0.0), dx_left + radius)
                        } else if min_d == dx_right {
                            (Vec2::new(1.0, 0.0), dx_right + radius)
                        } else if min_d == dy_top {
                            (Vec2::new(0.0, -1.0), dy_top + radius)
                        } else {
                            (Vec2::new(0.0, 1.0), dy_bot + radius)
                        }
                    };
                    cur_pos = cur_pos.add(normal.scale(push));
                    if cur_vel.dot(normal) < 0.0 {
                        cur_vel = cur_vel.slide_along_wall(normal);
                    }
                }
            }
        }

        let fell_into_void = self.tile_at_pos(cur_pos) == TileKind::Void;
        (cur_pos, cur_vel, fell_into_void)
    }

    /// Raycast sinar laser dari `origin` searah `dir` hingga menyentuh dinding atau `max_range`.
    pub fn cast_laser(&self, origin: Vec2, dir: Vec2, max_range: f32) -> Vec2 {
        let unit = dir.normalize();
        if unit.norm() < 1e-6 {
            return origin;
        }
        let step = 0.12_f32;
        let mut t = 0.25_f32;
        while t < max_range {
            let p = origin.add(unit.scale(t));
            let c = p.x.floor() as isize;
            let r = p.y.floor() as isize;
            if self.is_solid(c, r) {
                return p;
            }
            t += step;
        }
        origin.add(unit.scale(max_range))
    }

    pub fn export_ascii(&self) -> Vec<String> {
        RAW_MAP.iter().map(|s| (*s).to_string()).collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wall_collision_slides_along_wall() {
        let map = StationMap::new();
        // Dinding di atas koridor start berada pada row 15 (y=15..16).
        // Robot di (4.5, 16.35) bergerak diagonal ke kanan-atas.
        let pos = Vec2::new(4.5, 16.35);
        let vel = Vec2::new(4.0, -4.0);
        let (next_pos, slid_vel, fell) = map.move_circle(pos, vel, 0.32, 0.1);
        assert!(!fell);
        assert!(next_pos.y >= 16.319, "robot menembus dinding atas: {}", next_pos.y);
        assert!(next_pos.x > pos.x, "robot harus meluncur ke kanan");
        assert!(slid_vel.y.abs() < 1e-3 && slid_vel.x > 0.0);
    }

    #[test]
    fn closed_gate_blocks_until_opened() {
        let mut map = StationMap::new();
        assert!(map.is_solid(50, 17));
        map.gate_open = true;
        assert!(!map.is_solid(50, 17));
    }

    #[test]
    fn raw_map_rows_are_exact_width() {
        for (r, row) in RAW_MAP.iter().enumerate() {
            assert_eq!(row.len(), MAP_COLS, "row {r} has len {}", row.len());
        }
    }
}
