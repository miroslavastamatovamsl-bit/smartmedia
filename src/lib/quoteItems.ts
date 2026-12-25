import type { Billboard } from '../types/billboard';

export interface QuoteItemState {
  billboardId: string;
  billboardCode: string;
  billboardTitle: string;
  size: string;
  rentalPeriodDays: number;
  rentalPrice: number;
  printRequired: boolean;
  printSqm: number;
  printPricePerSqm: number;
  mountingRequired: boolean;
  mountingFee: number;
  designRequired: boolean;
  designFee: number;
  included?: boolean; // false = не влиза в офертата и PDF файла
}

export interface Services {
  print: boolean;
  mounting: boolean;
  design: boolean;
}

const sqmFromSize = (size: string) => {
  const m = size.match(/(\d+(?:[.,]\d+)?)\s*[xх]\s*(\d+(?:[.,]\d+)?)/i);
  return m ? Number((parseFloat(m[1].replace(',', '.')) * parseFloat(m[2].replace(',', '.'))).toFixed(2)) : 12;
};

export function itemFromBillboard(b: Billboard, months?: number, services: Services = { print: true, mounting: true, design: false }): QuoteItemState {
  return {
    billboardId: b.id,
    billboardCode: b.code,
    billboardTitle: b.title,
    size: b.size,
    rentalPeriodDays: months ? months * 30 : 14,
    rentalPrice: months ? b.monthlyPrice * months : Math.round(b.monthlyPrice / 2),
    printRequired: services.print,
    printSqm: sqmFromSize(b.size),
    printPricePerSqm: 8.5,
    mountingRequired: services.mounting,
    mountingFee: 75,
    designRequired: services.design,
    designFee: 40
  };
}

export function describeServices(s: Services) {
  const names = [s.print && 'печат', s.mounting && 'монтаж', s.design && 'дизайн'].filter(Boolean);
  return `Услуги: ${names.join(', ') || 'само наем'}`;
}

// Разчита запитване като „BS-002 (…) - 3 мес. Услуги: печат, монтаж“
export function itemsFromRequest(text: string, billboards: Billboard[]): QuoteItemState[] {
  const months = Number(text.match(/(\d+)\s*мес/)?.[1]) || 1;
  const list = text.match(/Услуги:(.*)/)?.[1];
  const services = list === undefined ? undefined
    : { print: list.includes('печат'), mounting: list.includes('монтаж'), design: list.includes('дизайн') };
  const upper = text.toUpperCase();
  return billboards
    .filter(b => new RegExp(`(^|[^A-Z0-9])${b.code.toUpperCase()}(?![0-9])`).test(upper))
    .map(b => itemFromBillboard(b, months, services));
}
