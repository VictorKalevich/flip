/** Наборы картинок карточек — системные эмодзи (research R5): только Unicode ≤ 14, есть в iOS 16. */

export const CARD_SET_IDS = ['animals', 'food', 'transport', 'nature', 'play'] as const;
export type CardSetId = (typeof CARD_SET_IDS)[number];

export interface CardSet {
  id: CardSetId;
  images: readonly string[];
  preview: readonly string[];
}

const split = (s: string) => s.split(' ');

export const CARD_SETS: readonly CardSet[] = [
  {
    id: 'animals',
    images: split('🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🦆 🦉 🐴 🦄 🐝 🐞 🦋 🐢 🐙 🐬 🐳 🦀'),
    preview: ['🐶', '🦊', '🐼'],
  },
  {
    id: 'food',
    images: split('🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑 🥦 🥕 🌽 🥐 🧀 🍕 🍩 🍪 🧁 🍭 🍫'),
    preview: ['🍎', '🍓', '🍩'],
  },
  {
    id: 'transport',
    images: split('🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚜 🏍️ 🛵 🚲 🛴 🚂 🚇 🚊 ✈️ 🚁 🚀 🛸 ⛵ 🚤 🛳️ 🚢'),
    preview: ['🚗', '🚀', '⛵'],
  },
  {
    id: 'nature',
    images: split('☀️ 🌙 ⭐ 🌈 ☁️ ⚡ ❄️ 🔥 💧 🌊 🌍 🪐 ☄️ 🌸 🌻 🌹 🌷 🍀 🌲 🌵 🍄 🍁 🌴 🐚 🌋 ⛄ 🌺 🌼'),
    preview: ['🌈', '🌻', '⭐'],
  },
  {
    id: 'play',
    images: split('⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🥊 🎯 🎳 🪁 🛹 🏆 🎮 🎲 🧩 🧸 🪀 🎨 🎸 🎺 🥁 🎻 🎹 🎈'),
    preview: ['⚽', '🎲', '🧸'],
  },
];

export function isCardSetId(value: unknown): value is CardSetId {
  return typeof value === 'string' && (CARD_SET_IDS as readonly string[]).includes(value);
}

export function cardSetById(id: CardSetId): CardSet {
  return CARD_SETS.find((s) => s.id === id)!;
}
