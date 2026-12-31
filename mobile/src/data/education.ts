export interface LearningArticle {
  id: string;
  category: 'Protein' | 'Everyday nutrition' | 'Supplements';
  title: string;
  summary: string;
  sourceLabel: string;
  sourceUrl: string;
}

export const learningArticles: LearningArticle[] = [
  {
    id: 'protein-basics',
    category: 'Protein',
    title: 'Protein is one part of recovery',
    summary:
      'Protein supplies amino acids used to build and repair body tissues. The adult RDA of 0.8 g/kg/day is a general reference for healthy adults, not a personalized sport target. Needs vary with age, activity, health, and overall energy intake; a registered dietitian can help with individual questions.',
    sourceLabel: 'National Academies: Dietary Reference Intakes',
    sourceUrl:
      'https://nap.nationalacademies.org/catalog/10490/dietary-reference-intakes-for-energy-carbohydrate-fiber-fatty-acids-cholesterol-protein-and-amino-acids',
  },
  {
    id: 'everyday-pattern',
    category: 'Everyday nutrition',
    title: 'Build a pattern, not a perfect plate',
    summary:
      'Public guidance emphasizes variety across vegetables, fruits, whole grains, protein foods, and other nutrient-dense choices. Food preferences, access, culture, allergies, and health needs matter; no single meal template fits everyone.',
    sourceLabel: 'Dietary Guidelines for Americans',
    sourceUrl: 'https://www.dietaryguidelines.gov/',
  },
  {
    id: 'supplement-safety',
    category: 'Supplements',
    title: 'Check the source before the label promise',
    summary:
      'In the United States, FDA does not approve dietary supplements for safety and effectiveness before they are marketed. Supplements can interact with medicines or health conditions. Talk with a doctor or pharmacist before use, especially during pregnancy, before surgery, or when taking medication.',
    sourceLabel: 'FDA: Information for Consumers on Using Dietary Supplements',
    sourceUrl:
      'https://www.fda.gov/food/dietary-supplements/information-consumers-using-dietary-supplements',
  },
];
