import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export interface TripInput {
  current_location: string;
  pickup_location: string;
  dropoff_location: string;
  current_cycle_used: number;
}

export interface Location {
  lat: number;
  lon: number;
  display_name: string;
}

export interface ScheduleSegment {
  status: 'driving' | 'on_duty' | 'off_duty' | 'sleeper';
  start_hour: number;
  end_hour: number;
  location: string;
  miles: number;
  description: string;
}

export interface DayLog {
  day: number;
  segments: ScheduleSegment[];
  total_miles: number;
  remarks: string[];
  totals: {
    off_duty: number;
    sleeper: number;
    driving: number;
    on_duty: number;
  };
}

export interface Stop {
  type: 'pickup' | 'dropoff' | 'fuel' | 'rest' | 'break';
  location: string;
  start_hour: number;
  end_hour: number;
  description: string;
}

export interface TripResult {
  route: {
    geometry: any;
    total_distance_miles: number;
    total_duration_hours: number;
  };
  locations: {
    current: Location;
    pickup: Location;
    dropoff: Location;
  };
  schedule: ScheduleSegment[];
  daily_logs: DayLog[];
  stops: Stop[];
}

export async function planTrip(input: TripInput): Promise<TripResult> {
  const response = await axios.post(`${API_BASE}/api/trip/plan/`, input);
  return response.data.data;
}
