export interface Recipe {
  id: string;
  name: string;
  description: string;
  prepMinutes: number;
  ingredients: string[];
  steps: string[];
}

export const recipes: Recipe[] = [
  {
    id: 'berry-oat-bowl',
    name: 'Berry oat bowl',
    description: 'A simple make-ahead breakfast with flexible toppings.',
    prepMinutes: 10,
    ingredients: [
      'Rolled oats',
      'Plain yogurt or unsweetened alternative',
      'Milk or unsweetened alternative',
      'Mixed berries',
      'Chia seeds',
    ],
    steps: [
      'Stir oats, yogurt, and milk together in a covered container.',
      'Refrigerate for at least 4 hours or overnight.',
      'Top with berries and chia seeds before serving.',
    ],
  },
  {
    id: 'chicken-chickpea-bowl',
    name: 'Chicken and chickpea bowl',
    description: 'A mix-and-match grain bowl; swap the protein or vegetables to suit.',
    prepMinutes: 25,
    ingredients: [
      'Cooked chicken',
      'Canned chickpeas',
      'Cooked brown rice or quinoa',
      'Cucumber',
      'Cherry tomatoes',
      'Lemon',
      'Olive oil',
    ],
    steps: [
      'Rinse and drain the chickpeas.',
      'Slice the cucumber and tomatoes; warm the cooked grain and chicken.',
      'Assemble in a bowl and finish with lemon juice and olive oil.',
    ],
  },
  {
    id: 'tofu-vegetable-stir-fry',
    name: 'Tofu and vegetable stir-fry',
    description: 'A flexible skillet meal served with a grain of choice.',
    prepMinutes: 25,
    ingredients: [
      'Firm tofu',
      'Mixed stir-fry vegetables',
      'Cooked rice',
      'Low-sodium soy sauce or alternative',
      'Fresh ginger',
      'Neutral cooking oil',
    ],
    steps: [
      'Press excess moisture from tofu and cut it into cubes.',
      'Brown tofu in a lightly oiled pan, then set it aside.',
      'Cook vegetables and ginger until tender-crisp; return tofu to the pan.',
      'Add a small splash of sauce and serve with cooked rice.',
    ],
  },
  {
    id: 'lentil-vegetable-soup',
    name: 'Lentil vegetable soup',
    description: 'A one-pot meal that keeps well for a later serving.',
    prepMinutes: 40,
    ingredients: [
      'Dry lentils',
      'Carrots',
      'Yellow onion',
      'Canned chopped tomatoes',
      'Vegetable broth',
      'Ground cumin',
      'Baby spinach',
    ],
    steps: [
      'Dice the carrots and onion.',
      'Simmer lentils, carrots, onion, tomatoes, broth, and cumin until the lentils are tender.',
      'Stir in spinach until wilted, then season to taste.',
    ],
  },
];
