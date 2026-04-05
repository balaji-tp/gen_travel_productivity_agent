/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface GPSPoint {
  lat: number;
  lng: number;
  timestamp: number;
}

export interface Expense {
  id: string;
  category: 'Fuel' | 'Food' | 'Ticket' | 'Toll' | 'Hotel' | 'Other';
  amount: number;
  note: string;
}

export interface Trip {
  id: string;
  startTime: number;
  endTime?: number;
  duration: number; // minutes
  distance: number; // km
  gpsPoints: GPSPoint[];
  expenses: Expense[];
  notes: string;
  summary?: string;
  transportType: string;
}

export interface Accommodation {
  name: string;
  type: string;
  price: string;
  tip: string;
}

export interface TransportInfo {
  recommended: string;
  local: string;
  estimatedCost: string;
}

export interface FoodItem {
  name: string;
  type: string;
  price: string;
  mustTry: boolean;
}

export interface ItineraryDay {
  day: number;
  title: string;
  morning: string;
  afternoon: string;
  evening: string;
  tips: string;
}

export interface EstimatedBudget {
  accommodation: string;
  food: string;
  transport: string;
  activities: string;
  total: string;
}

export interface TripPlan {
  id: string;
  destination: string;
  startDate: string;
  endDate: string;
  days: number;
  budget: string;
  groupSize: number;
  interests: string[];
  transportPreference: string;
  specialNotes: string;
  
  // AI Generated fields
  overview: string;
  accommodation: Accommodation;
  transport: TransportInfo;
  food: FoodItem[];
  itinerary: ItineraryDay[];
  mustVisit: string[];
  estimatedBudget: EstimatedBudget;
  packingList: string[];
  bestTimeToVisit: string;
  emergencyTips: string;
  
  createdAt: number;
}
