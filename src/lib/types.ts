export type Pricing = 'hourly' | 'start' | 'quote';
export type Mover = {
  id: string; name: string; line1: string; line2: string; font: string; fontSize: number;
  color: string; onColor: string; tint: string;
  pricing: Pricing; rate?: number; from?: number; hourAdjust?: number;
  rating: number | null; reviews: number | null; miles: number | null;
  city: string; lat: number | null; lng: number | null; area: string;
  tagline: string; about: string; services: string[]; photos: string[]; crew: string; replies: string;
};
export type MoveStatus = 'plan' | 'sent' | 'offer' | 'booked';
export type Offer = { moverId: string; pricing: Pricing; rate?: number; total: number; hours?: number; message: string; crew: string; fees: string };
export type Message = { id: string; mine: boolean; text: string };
export type Move = {
  from: string; fromNote: string; to: string; toNote: string; date: string; window: string; note: string;
  items: Record<string, number>; status: MoveStatus; moverId: string | null; offer: Offer | null; messages: Message[]; done: string[];
};
