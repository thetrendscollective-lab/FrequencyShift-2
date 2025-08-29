export interface FrequencyInfo {
  frequency: number;
  name: string;
  description: string;
  benefits: string[];
  category: 'harmful' | 'natural' | 'solfeggio';
  color: string;
}

export const frequencies: FrequencyInfo[] = [
  {
    frequency: 440,
    name: "Standard Tuning",
    description: "The international standard adopted in 1955, though critics argue it creates dissonance and agitation.",
    benefits: [],
    category: 'harmful',
    color: 'red',
  },
  {
    frequency: 432,
    name: "Natural Harmony",
    description: "Known as the natural tuning, linked to Earth's resonance and cosmic harmony.",
    benefits: [
      "Heart-centered and peaceful",
      "Promotes creativity and relaxation",
      "Aligns with natural resonance",
      "Enhances balance and well-being"
    ],
    category: 'natural',
    color: 'amber',
  },
  {
    frequency: 444,
    name: "Angelic Resonance",
    description: "Experienced as brilliant, luminous, and uplifting. Known as the angelic frequency.",
    benefits: [
      "Opens clarity and courage",
      "Connects to higher realms",
      "Bright and uplifting energy",
      "Enhanced spiritual awareness"
    ],
    category: 'natural',
    color: 'slate',
  },
  {
    frequency: 396,
    name: "Liberation",
    description: "The first Solfeggio frequency, focused on liberating guilt and fear.",
    benefits: [
      "Releases fear and guilt",
      "Promotes grounding and security",
      "Overcomes anxiety",
      "Clears negative thought patterns"
    ],
    category: 'solfeggio',
    color: 'red',
  },
  {
    frequency: 417,
    name: "Change",
    description: "Facilitates change and new beginnings, helping clear negative energy.",
    benefits: [
      "Promotes forgiveness",
      "Facilitates transformation",
      "Clears negative energy",
      "Encourages new beginnings"
    ],
    category: 'solfeggio',
    color: 'orange',
  },
  {
    frequency: 528,
    name: "Love Frequency",
    description: "Known as the 'Love Frequency', promotes DNA repair and transformation.",
    benefits: [
      "DNA repair and healing",
      "Opens the heart chakra",
      "Enhances love and compassion",
      "Promotes miraculous transformation"
    ],
    category: 'solfeggio',
    color: 'green',
  },
  {
    frequency: 639,
    name: "Harmony",
    description: "Enhances communication and harmony in relationships.",
    benefits: [
      "Improves communication",
      "Promotes empathy and understanding",
      "Enhances relationship harmony",
      "Develops unity consciousness"
    ],
    category: 'solfeggio',
    color: 'blue',
  },
  {
    frequency: 741,
    name: "Expression",
    description: "Awakens intuition and promotes self-expression and truth.",
    benefits: [
      "Awakens intuition",
      "Promotes self-expression",
      "Helps solve problems",
      "Leads to spiritual purification"
    ],
    category: 'solfeggio',
    color: 'indigo',
  },
  {
    frequency: 852,
    name: "Intuition",
    description: "Returns you to spiritual order and awakens inner strength.",
    benefits: [
      "Develops intuition",
      "Dissolves illusions",
      "Awakens inner strength",
      "Promotes spiritual clarity"
    ],
    category: 'solfeggio',
    color: 'purple',
  },
  {
    frequency: 963,
    name: "Divine Connection",
    description: "Activates the crown chakra and promotes unity consciousness.",
    benefits: [
      "Activates crown chakra",
      "Promotes unity consciousness",
      "Divine connection",
      "Spiritual enlightenment"
    ],
    category: 'solfeggio',
    color: 'violet',
  },
];

export const getFrequencyByValue = (freq: number): FrequencyInfo | undefined => {
  return frequencies.find(f => f.frequency === freq);
};

export const getSolfeggioFrequencies = (): FrequencyInfo[] => {
  return frequencies.filter(f => f.category === 'solfeggio');
};

export const getNaturalFrequencies = (): FrequencyInfo[] => {
  return frequencies.filter(f => f.category === 'natural');
};
