export type Pricing = 'hourly' | 'start' | 'quote' | 'custom';
export type Mover = {
  id: string; name: string; line1: string; line2: string; font: string; fontSize: number;
  /** Logo shown on the truck side instead of lettering, when the mover chose it. */ logo?: string;
  /** The mover's uploaded logo, shown as a small badge by their name. */ badge?: string;
  /** A crew photo the mover chose to show in place of the truck. */ cover?: string;
  color: string; onColor: string; tint: string;
  pricing: Pricing; rate?: number; from?: number; hourAdjust?: number;
  rating: number | null; reviews: number | null; miles: number | null;
  city: string; lat: number | null; lng: number | null; area: string;
  tagline: string; about: string; services: string[]; serviceIds?: string[] | null; verified?: boolean; look?: 'letters' | 'logo' | 'crew'; coverage?: 'area' | 'radius' | 'farther' | ''; distance?: number | null; photos: string[]; crew: string; replies: string;
  // The mover's own statement. PackRocket does not verify insurance.
  insurance: '' | 'insured' | 'on_request' | 'none';
};
export type MoveStatus = 'plan' | 'sent' | 'offer' | 'booked';
export type Offer = { moverId: string; pricing: Pricing; rate?: number; total: number; hours?: number; message: string; crew: string; fees: string };
export type Message = { id: string; mine: boolean; text: string };
// Something the customer typed in because it isn't on the list (a treadmill, a safe, a pool table).
export type OtherItem = { name: string; size: 'Small' | 'Medium' | 'Large'; qty: number };
export type Move = {
  name: string; phone: string; from: string; fromNote: string; to: string; toNote: string;
  fromCity?: string; fromState?: string; fromZip?: string; toCity?: string; toState?: string; toZip?: string; date: string; window: string; note: string;
  items: Record<string, number>; other?: OtherItem[]; status: MoveStatus; moverId: string | null; offer: Offer | null; messages: Message[]; done: string[];
};
