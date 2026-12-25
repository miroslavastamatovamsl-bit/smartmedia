// Двубуквен код по област; следва примерите BS, SF, SZ
export const REGIONS: [string, string][] = [
  ['BS', 'Бургас'], ['BG', 'Благоевград'], ['VN', 'Варна'], ['VT', 'Велико Търново'], ['VD', 'Видин'],
  ['VR', 'Враца'], ['GB', 'Габрово'], ['DO', 'Добрич'], ['KJ', 'Кърджали'], ['KN', 'Кюстендил'],
  ['LV', 'Ловеч'], ['MN', 'Монтана'], ['PZ', 'Пазарджик'], ['PK', 'Перник'], ['PL', 'Плевен'],
  ['PD', 'Пловдив'], ['RZ', 'Разград'], ['RS', 'Русе'], ['SS', 'Силистра'], ['SL', 'Сливен'],
  ['SM', 'Смолян'], ['SF', 'София (град)'], ['SO', 'София (област)'], ['SZ', 'Стара Загора'],
  ['TG', 'Търговище'], ['HS', 'Хасково'], ['SN', 'Шумен'], ['YB', 'Ямбол']
];

export function nextCode(prefix: string, existing: string[], skip = 0) {
  const numbers = existing
    .filter(code => code.startsWith(`${prefix}-`))
    .map(code => Number(code.slice(prefix.length + 1)) || 0);
  return `${prefix}-${String(Math.max(0, ...numbers) + 1 + skip).padStart(3, '0')}`;
}
