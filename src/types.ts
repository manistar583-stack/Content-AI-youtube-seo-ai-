export interface ThumbnailConcept {
  concept: string;
  prompt: string;
  textOverlay: string;
  whyItWorks: string;
  colorsAndStyle: string;
}

export interface OptimizationResult {
  keywords: {
    primary: string;
    secondary: string[];
    longTail: string[];
  };
  titles: string[];
  description: string;
  tags: string[];
  hashtags: string[];
  thumbnails: ThumbnailConcept[];
  chapters: Array<{ time: string; title: string }>;
  competitors: Array<{
    archetype: string;
    description: string;
    differentiationStrategy: string;
  }>;
  seoScore: {
    score: number;
    suggestions: string[];
  };
  growthTips: {
    bestTime: string;
    length: string;
    endScreen: string[];
    watchTime: string[];
  };
}
