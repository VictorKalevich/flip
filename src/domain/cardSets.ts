/** Наборы картинок карточек — системные эмодзи (research R5): только Unicode ≤ 14, есть в iOS 16; буквы и числа (фича 012). */

export const CARD_SET_IDS = [
  'animals',
  'food',
  'transport',
  'nature',
  'play',
  'mixed',
  'flags',
  'letters',
  'numbers',
  'smileys',
  'clocks',
] as const;
export type CardSetId = (typeof CARD_SET_IDS)[number];

interface Pictures {
  images: readonly string[];
  preview: readonly string[];
}

export interface CardSet extends Pictures {
  id: CardSetId;
  /** Буквы и числа: рисуются текстом, а не эмодзи. */
  text?: true;
  /** Картинки английского интерфейса, если они другие; столько же, сколько в images. */
  en?: Pictures;
}

const split = (s: string) => s.split(' ');

const THEMED: readonly CardSet[] = [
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

export const CARD_SETS: readonly CardSet[] = [
  ...THEMED,
  { id: 'mixed', images: THEMED.flatMap((set) => set.images), preview: ['🦊', '🍓', '🚀'] },
  {
    id: 'flags',
    images: split('🇯🇵 🇧🇷 🇨🇦 🇫🇷 🇩🇪 🇮🇹 🇪🇸 🇵🇹 🇬🇧 🇮🇪 🇳🇱 🇧🇪 🇨🇭 🇦🇹 🇸🇪 🇳🇴 🇩🇰 🇫🇮 🇮🇸 🇵🇱 🇨🇿 🇬🇷 🇹🇷 🇺🇸 🇲🇽 🇦🇷 🇰🇷 🇨🇳 🇮🇳 🇦🇺 🇿🇦 🇪🇬'),
    preview: ['🇯🇵', '🇧🇷', '🇨🇦'],
  },
  {
    id: 'letters',
    text: true,
    images: split('А Б В Г Д Е Ж З И К Л М Н О П Р С Т У Ф Х Ц Ч Ш Ю Я'),
    preview: ['А', 'Б', 'В'],
    en: { images: split('A B C D E F G H I J K L M N O P Q R S T U V W X Y Z'), preview: ['A', 'B', 'C'] },
  },
  {
    id: 'numbers',
    text: true,
    images: Array.from({ length: 30 }, (_, i) => String(i + 1)),
    preview: ['3', '7', '12'],
  },
  {
    id: 'smileys',
    images: split('😀 😃 😄 😁 😆 😅 🤣 😂 🙂 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😙 🥲 😋 😛 😜 🤪 😝 🤗 🤭 😏 😌 😎'),
    preview: ['😀', '😃', '😄'],
  },
  {
    id: 'clocks',
    images: split('🕐 🕑 🕒 🕓 🕔 🕕 🕖 🕗 🕘 🕙 🕚 🕛 🕜 🕝 🕞 🕟 🕠 🕡 🕢 🕣 🕤 🕥 🕦 🕧'),
    preview: ['🕐', '🕑', '🕒'],
  },
];

export function isCardSetId(value: unknown): value is CardSetId {
  return typeof value === 'string' && (CARD_SET_IDS as readonly string[]).includes(value);
}

export function cardSetById(id: CardSetId): CardSet {
  return CARD_SETS.find((s) => s.id === id)!;
}

/** Картинки набора на языке интерфейса. */
export function imagesOf(id: CardSetId, lang: 'ru' | 'en'): Pictures {
  const set = cardSetById(id);
  return lang === 'en' && set.en ? set.en : set;
}
