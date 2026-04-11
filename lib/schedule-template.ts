/**
 * Pre-defined 16-player pairing schedule for the Scottish Classic format.
 * Each session lists segments (hole ranges), and each segment has 4 matches.
 * A match is two teams of two draw numbers: team1 [A,B] vs team2 [C,D].
 *
 * Draw numbers are assigned to players by the admin (1–16).
 * The schedule is fully determined once draw numbers are set.
 */

export type SegmentMatch = {
  team1: [number, number]; // draw numbers
  team2: [number, number]; // draw numbers
};

export type SessionSegment = {
  holeStart: number;
  holeEnd: number;
  /** If true, this segment is played as singles — render a Singles label, not pair matchups */
  isSingles?: boolean;
  matches: SegmentMatch[];
};

export type ScheduleSession = {
  /** Display name for this session */
  name: string;
  /** Which venue/course this session is played at */
  venueName: string;
  /** Day number (1, 2, or 3) */
  day: number;
  /** 'AM' or 'PM' */
  timeOfDay: "AM" | "PM" | "Day";
  /** Format used to calculate adjusted handicap */
  format: "pairs" | "singles";
  /** Hole segments within this session */
  segments: SessionSegment[];
};

export const SCHEDULE: ScheduleSession[] = [
  // ── Day 1, Morning at Priest ──────────────────────────────────────────────
  {
    name: "Day 1 Morning",
    venueName: "Priest",
    day: 1,
    timeOfDay: "AM",
    format: "pairs",
    segments: [
      {
        holeStart: 1,
        holeEnd: 3,
        matches: [
          { team1: [1, 2], team2: [3, 4] },
          { team1: [5, 6], team2: [7, 8] },
          { team1: [9, 10], team2: [11, 12] },
          { team1: [13, 14], team2: [15, 16] },
        ],
      },
      {
        holeStart: 4,
        holeEnd: 6,
        matches: [
          { team1: [1, 3], team2: [2, 4] },
          { team1: [5, 7], team2: [6, 8] },
          { team1: [9, 11], team2: [10, 12] },
          { team1: [13, 15], team2: [14, 16] },
        ],
      },
      {
        holeStart: 7,
        holeEnd: 9,
        matches: [
          { team1: [1, 4], team2: [2, 3] },
          { team1: [5, 8], team2: [6, 7] },
          { team1: [9, 12], team2: [10, 11] },
          { team1: [13, 16], team2: [14, 15] },
        ],
      },
      { holeStart: 10, holeEnd: 18, isSingles: true, matches: [] },
    ],
  },

  // ── Day 1, Afternoon at Hunt ──────────────────────────────────────────────
  {
    name: "Day 1 Afternoon",
    venueName: "Hunt",
    day: 1,
    timeOfDay: "PM",
    format: "pairs",
    segments: [
      {
        holeStart: 1,
        holeEnd: 3,
        matches: [
          { team1: [1, 5], team2: [9, 13] },
          { team1: [2, 6], team2: [10, 14] },
          { team1: [3, 7], team2: [11, 15] },
          { team1: [4, 8], team2: [12, 16] },
        ],
      },
      {
        holeStart: 4,
        holeEnd: 6,
        matches: [
          { team1: [1, 9], team2: [5, 13] },
          { team1: [2, 10], team2: [6, 14] },
          { team1: [3, 11], team2: [7, 15] },
          { team1: [4, 12], team2: [8, 16] },
        ],
      },
      {
        holeStart: 7,
        holeEnd: 9,
        matches: [
          { team1: [1, 13], team2: [5, 9] },
          { team1: [2, 14], team2: [6, 10] },
          { team1: [3, 15], team2: [7, 11] },
          { team1: [4, 16], team2: [8, 12] },
        ],
      },
      { holeStart: 10, holeEnd: 18, isSingles: true, matches: [] },
    ],
  },

  // ── Day 2, Morning at Priest ──────────────────────────────────────────────
  {
    name: "Day 2 Morning",
    venueName: "Priest",
    day: 2,
    timeOfDay: "AM",
    format: "pairs",
    segments: [
      {
        holeStart: 1,
        holeEnd: 3,
        matches: [
          { team1: [1, 6], team2: [11, 16] },
          { team1: [2, 5], team2: [12, 15] },
          { team1: [3, 8], team2: [9, 14] },
          { team1: [4, 7], team2: [10, 13] },
        ],
      },
      {
        holeStart: 4,
        holeEnd: 6,
        matches: [
          { team1: [1, 11], team2: [6, 16] },
          { team1: [2, 12], team2: [5, 15] },
          { team1: [3, 9], team2: [8, 14] },
          { team1: [4, 10], team2: [7, 13] },
        ],
      },
      {
        holeStart: 7,
        holeEnd: 9,
        matches: [
          { team1: [1, 16], team2: [6, 11] },
          { team1: [2, 15], team2: [5, 12] },
          { team1: [3, 14], team2: [8, 9] },
          { team1: [4, 13], team2: [7, 10] },
        ],
      },
      { holeStart: 10, holeEnd: 18, isSingles: true, matches: [] },
    ],
  },

  // ── Day 2, Afternoon at Priest ────────────────────────────────────────────
  {
    name: "Day 2 Afternoon",
    venueName: "Priest",
    day: 2,
    timeOfDay: "PM",
    format: "pairs",
    segments: [
      {
        holeStart: 1,
        holeEnd: 3,
        matches: [
          { team1: [1, 7], team2: [12, 14] },
          { team1: [2, 8], team2: [11, 13] },
          { team1: [3, 5], team2: [10, 16] },
          { team1: [4, 6], team2: [9, 15] },
        ],
      },
      {
        holeStart: 4,
        holeEnd: 6,
        matches: [
          { team1: [1, 12], team2: [7, 14] },
          { team1: [2, 11], team2: [8, 13] },
          { team1: [3, 10], team2: [5, 16] },
          { team1: [4, 9], team2: [6, 15] },
        ],
      },
      {
        holeStart: 7,
        holeEnd: 9,
        matches: [
          { team1: [1, 14], team2: [7, 12] },
          { team1: [2, 13], team2: [8, 11] },
          { team1: [3, 16], team2: [5, 10] },
          { team1: [4, 15], team2: [6, 9] },
        ],
      },
      { holeStart: 10, holeEnd: 18, isSingles: true, matches: [] },
    ],
  },

  // ── Day 3 at Hexham ───────────────────────────────────────────────────────
  {
    name: "Day 3",
    venueName: "Hexham",
    day: 3,
    timeOfDay: "Day",
    format: "pairs",
    segments: [
      {
        holeStart: 1,
        holeEnd: 3,
        matches: [
          { team1: [1, 8], team2: [10, 15] },
          { team1: [2, 7], team2: [9, 16] },
          { team1: [3, 6], team2: [12, 13] },
          { team1: [4, 5], team2: [11, 14] },
        ],
      },
      {
        holeStart: 4,
        holeEnd: 6,
        matches: [
          { team1: [1, 10], team2: [8, 15] },
          { team1: [2, 9], team2: [7, 16] },
          { team1: [3, 12], team2: [6, 13] },
          { team1: [4, 11], team2: [5, 14] },
        ],
      },
      {
        holeStart: 7,
        holeEnd: 9,
        matches: [
          { team1: [1, 15], team2: [8, 10] },
          { team1: [2, 16], team2: [7, 9] },
          { team1: [3, 13], team2: [6, 12] },
          { team1: [4, 14], team2: [5, 11] },
        ],
      },
      { holeStart: 10, holeEnd: 18, isSingles: true, matches: [] },
    ],
  },
];
