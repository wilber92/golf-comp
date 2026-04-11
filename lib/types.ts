export type Competition = {
  id: string;
  name: string;
  status: string;
  player_limit: number;
  created_at: string;
};

export type Course = {
  id: string;
  competition_id: string;
  name: string;
  slope_rating: number | null;
  course_rating: number | null;
};

export type Hole = {
  id: string;
  course_id: string;
  hole_number: number;
  par: number;
  stroke_index: number;
  yardage: number | null;
};

export type Player = {
  id: string;
  competition_id: string;
  name: string;
  handicap: number;
  draw_number: number | null;
};

export type Round = {
  id: string;
  competition_id: string;
  name: string;
  format: string;
  order: number;
  hole_start: number | null;
  hole_end: number | null;
  course_id: string | null;
  tee_time: string | null;
  scores_published: boolean;
};

export type Pairing = {
  id: string;
  round_id: string;
  group_number: number;
  tee_time: string | null;
};

export type PairingPlayer = {
  id: string;
  pairing_id: string;
  player_id: string;
};

export type Score = {
  id: string;
  round_id: string;
  player_id: string;
  hole_number: number;
  stableford_points: number;
};

export type Photo = {
  id: string;
  competition_id: string | null;
  storage_path: string;
  public_url: string;
  caption: string | null;
  uploaded_by: string | null;
  category: string;
  created_at: string;
};

export type Video = {
  id: string;
  competition_id: string | null;
  embed_url: string;
  title: string | null;
  uploaded_by: string | null;
  created_at: string;
};
