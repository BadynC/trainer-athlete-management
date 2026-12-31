export interface BasketballDrill {
  id: string;
  name: string;
  focus: string;
  durationMinutes: number;
  instructions: string;
}

export const basketballDrills: BasketballDrill[] = [
  {
    id: 'ball-handling-control',
    name: 'Stationary ball control',
    focus: 'Handle',
    durationMinutes: 6,
    instructions: 'Alternate comfortable low dribbles in each hand; pause if control or footing slips.',
  },
  {
    id: 'change-of-direction',
    name: 'Change-of-direction dribbles',
    focus: 'Handle',
    durationMinutes: 8,
    instructions: 'Move between marked points at an easy pace, changing hands with control.',
  },
  {
    id: 'form-shooting',
    name: 'Close-range form shots',
    focus: 'Shooting',
    durationMinutes: 10,
    instructions: 'Take relaxed shots from a comfortable distance and reset between attempts.',
  },
  {
    id: 'catch-and-shoot-footwork',
    name: 'Catch-and-shoot footwork',
    focus: 'Footwork',
    durationMinutes: 8,
    instructions: 'Practice balanced stops and set feet before a comfortable shot or pass.',
  },
  {
    id: 'defensive-slides',
    name: 'Defensive slide intervals',
    focus: 'Movement',
    durationMinutes: 6,
    instructions: 'Use short, controlled lateral steps with rest between efforts; avoid crossing feet.',
  },
  {
    id: 'free-throw-routine',
    name: 'Free-throw routine',
    focus: 'Shooting',
    durationMinutes: 8,
    instructions: 'Use the same calm setup each time and take a brief reset between shots.',
  },
];
