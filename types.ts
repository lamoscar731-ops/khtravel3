
export enum ItemType {
  SIGHTSEEING = 'SIGHTSEEING',
  FOOD = 'FOOD',
  RAMEN = 'RAMEN',
  COFFEE = 'COFFEE',
  ALCOHOL = 'ALCOHOL',
  TRANSPORT = 'TRANSPORT',
  SHOPPING = 'SHOPPING',
  HOTEL = 'HOTEL',
  MISC = 'MISC'
}

export enum Currency {
  JPY = 'JPY',
  USD = 'USD',
  TWD = 'TWD',
  KRW = 'KRW',
  EUR = 'EUR',
  HKD = 'HKD'
}

export type Language = 'EN' | 'TC';

export interface Tag {
  label: string;
  color: 'red' | 'gold' | 'gray';
}

export interface ItineraryItem {
  id: string;
  time: string;
  title: string;
  location: string;
  type: ItemType;
  description?: string;
  tips?: string[];
  tags?: Tag[];
  weather?: string;
  navQuery: string;
  mapsUrl?: string;
  transitInfo?: string; // 增量：存儲與下一個景點間的交通資訊
}

export interface ForecastItem {
  date: string;
  icon: string;
  temp: string;
}

export interface DayPlan {
  dayId: number;
  date: string;
  weatherSummary?: string;
  items: ItineraryItem[];
  backupItems?: ItineraryItem[];
  forecast?: ForecastItem[];
  paceAnalysis?: string;
  logicWarning?: string;
}

export interface BudgetProps {
  id: string;
  item: string;
  cost: number;
  category: string;
  currency: string;
  paidBy?: 'me' | 'partner' | 'unassigned';
  /** Amount of this expense assigned to the current user, in the expense currency. */
  myShare?: number;
}

export interface FlightInfo {
  id: string;
  flightNumber: string;
  departureTime: string;
  departureDate: string;
  departureAirport: string;
  arrivalTime: string;
  arrivalDate: string;
  arrivalAirport: string;
  gate?: string;
  terminal?: string;
}

export interface HotelInfo {
  id: string;
  name: string;
  address: string;
  checkIn: string;
  checkOut: string;
  bookingRef: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  number: string;
  note: string;
}

export interface ToBuyItem {
  id: string;
  shop: string;
  address: string;
  item: string;
  website: string;
  checked?: boolean;
}

// 增量添加：ToGoItem 欄位擴充
export interface ToGoItem {
  id: string;
  place: string;
  remarks: string;
  address?: string;
  url?: string;
}

export type SOSContact = EmergencyContact;

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface Trip {
  id: string;
  /** Supabase shared trip identifier; absent for local-only trips. */
  cloudId?: string;
  destination: string;
  startDate: string;
  itinerary: DayPlan[];
  flights: FlightInfo[];
  hotels: HotelInfo[];
  budget: BudgetProps[];
  contacts: EmergencyContact[];
  toGoList?: ToGoItem[];
  toBuyList?: ToBuyItem[];
  totalBudget?: number;
  checklist?: ChecklistItem[];
  notes?: string;
  coverImage?: string;
}

export interface AfterPartyRec {
  name: string;
  reason: string;
}
