/**
 * supabaseClient.ts
 * Supabase client initialization for MeetUp app
 * Location: lib/supabaseClient.ts
 */

import { createClient } from '@supabase/supabase-js';

// Validate environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env.local file.');
}

// Create Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    flowType: 'pkce',
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Type definitions for database
export type Profile = {
  id: string;
  username: string;
  full_name: string | null;
  bio: string | null;
  profile_picture_url: string | null;
  age: number | null;
  gender: string | null;
  interests: string[];
  verified: boolean;
  verification_date: string | null;
  created_at: string;
  updated_at: string;
};

export type Location = {
  id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  altitude: number | null;
  heading: number | null;
  speed: number | null;
  is_active: boolean;
  location_source: string;
  device_id: string | null;
  timestamp: string;
  created_at: string;
  updated_at: string;
};

export type Preference = {
  id: string;
  user_id: string;
  discovery_radius_km: number;
  location_sharing_enabled: boolean;
  show_online_status: boolean;
  age_min: number;
  age_max: number;
  gender_filter: string[];
  interests_filter: string[];
  allow_messages_from_strangers: boolean;
  allow_location_history: boolean;
  created_at: string;
  updated_at: string;
};

export type Connection = {
  id: string;
  user_id_1: string;
  user_id_2: string;
  status: 'matched' | 'blocked' | 'reported';
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  read: boolean;
  read_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Block = {
  id: string;
  blocker_id: string;
  blocked_id: string;
  reason: string | null;
  created_at: string;
};

export type Report = {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  reason: string;
  description: string | null;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  created_at: string;
  resolved_at: string | null;
};

export type AuditLog = {
  id: string;
  user_id: string | null;
  action: string;
  details: Record<string, any> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
};

export type NearbyUser = {
  user_id: string;
  username: string;
  distance_km: number;
  latitude: number;
  longitude: number;
  profile_picture_url: string | null;
};

export type Conversation = {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  read: boolean;
  created_at: string;
};
