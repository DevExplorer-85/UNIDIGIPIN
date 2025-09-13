

// FIX: Added a standard Json type definition to be used for Supabase JSONB columns instead of `any`.
export type Json =
  | string
  | number
  | boolean
  | null
  // FIX: Removed `| undefined` from the object property type. `undefined` is not a valid JSON value, and its presence was breaking Supabase's global type inference for the schema. Objects with optional properties must be sanitized before being inserted into a JSONB column.
  | { [key: string]: Json }
  | Json[]

// FIX: Converted all interfaces to type aliases to resolve complex generic type resolution issues with the Supabase client.
export type Address = {
    house_number?: string;
    road?: string;
    suburb?: string;
    city?: string;
    county?: string;
    state?: string;
    postcode?: string;
    country?: string;
    country_code?: string;
}

export type Place = {
    place_id: number;
    licence: string;
    osm_type: string;
    osm_id: number;
    boundingbox: string[];
    lat: string;
    lon: string;
    display_name: string;
    class: string;
    type: string;
    importance: number;
    icon?: string;
    address: Address;
    digiPin: string;
}

export type SelectedPlaceData = {
    digiPin: string;
    displayName: string;
    lat: string;
    lon: string;
    class?: string; // For landmark identification
    type?: string;  // For landmark identification
    address?: Address;
}

export type User = {
    id: string; // Supabase user ID
    email: string;
    name?: string;
    pictureUrl?: string;
    createdAt?: string; // Timestamp from Supabase
}

// NEW: Add Profile type for user data
export type Profile = {
    id: string; // Matches auth.users.id
    updated_at: string;
    full_name: string | null;
    avatar_url: string | null;
}

// FIX: Flattened SavedPin type to remove intersection, which can cause issues with Supabase type inference.
export type SavedPin = {
    digiPin: string;
    displayName: string;
    lat: string;
    lon: string;
    // FIX: Corrected type from optional string (`string | undefined`) to nullable string (`string | null`) to accurately reflect the Supabase `select` response for nullable text columns. This mismatch was causing a cascading type inference failure in the Supabase client.
    class: string | null;
    // FIX: Corrected type from optional string (`string | undefined`) to nullable string (`string | null`) to accurately reflect the Supabase `select` response for nullable text columns. This mismatch was causing a cascading type inference failure in the Supabase client.
    type: string | null;
    id: string; // Pin's own UUID from database
    user_id: string;
    created_at: string; // Timestamp from database
}

// --- Types for Emergency Response System ---

export type UnitType = 'Ambulance' | 'Fire Truck' | 'Police';

export type EmergencyUnit = {
    id:string;
    type: UnitType;
    lat: number;
    lon: number;
    station: string;
}

export type LogEntry = {
    timestamp: string;
    message: string;
    type: 'info' | 'route' | 'success' | 'warning';
}

export type UnitStatus = 'Dispatching' | 'En Route' | 'Rerouting' | 'On Scene';

export type DispatchStatus = {
    unit: EmergencyUnit | null;
    eta: number | null;
    route: [number, number][];
    logs: LogEntry[];
    status: UnitStatus | null;
}

export type EmergencyIncident = {
    id: string;
    user_id: string;
    created_at: string;
    emergencyType: string;
    // FIX: Using `Json` for the JSONB column to prevent Supabase client's TypeScript inference from failing for the entire schema.
    location: Json;
}

// FIX: Extracting inline object types into named types to help with TS resolution.
export type PersonalPlace = {
  user_id: string;
  // FIX: Using `Json | null` for nullable JSONB columns. This is necessary for Supabase's type inference to work correctly.
  home: Json | null;
  // FIX: Using `Json | null` for nullable JSONB columns. This is necessary for Supabase's type inference to work correctly.
  work: Json | null;
  updated_at: string;
};

// FIX: Extracting inline object types into named types to help with TS resolution.
export type Signup = {
  id: number;
  created_at: string;
  user_id: string;
  email: string;
};


// FIX: Extracted Insert and Update shapes into their own named types to resolve a cascading type failure in the Supabase client. This helps TypeScript resolve the complex generics by breaking down the schema definition.
export type PinsInsert = {
  digiPin: string;
  displayName: string;
  lat: string;
  lon: string;
  // FIX: Allow null for class and type on insert to match the Row type's nullability.
  class?: string | null;
  // FIX: Allow null for class and type on insert to match the Row type's nullability.
  type?: string | null;
  user_id: string;
};
export type PinsUpdate = {
  digiPin?: string;
  displayName?: string;
  lat?: string;
  lon?: string;
  // FIX: Allow null for class and type on update to match the Row type's nullability.
  class?: string | null;
  // FIX: Allow null for class and type on update to match the Row type's nullability.
  type?: string | null;
};
export type PersonalPlacesInsert = {
  user_id: string;
  // FIX: Using `Json | null` for nullable JSONB columns.
  home?: Json | null;
  // FIX: Using `Json | null` for nullable JSONB columns.
  work?: Json | null;
  updated_at?: string;
};
export type PersonalPlacesUpdate = {
  // FIX: Using `Json | null` for nullable JSONB columns.
  home?: Json | null;
  // FIX: Using `Json | null` for nullable JSONB columns.
  work?: Json | null;
  updated_at?: string;
};
export type EmergencyIncidentsInsert = {
  user_id: string;
  emergencyType: string;
  location: Json;
};
export type EmergencyIncidentsUpdate = {
  emergencyType?: string;
  location?: Json;
};
export type SignupsInsert = {
  user_id: string;
  email: string;
};
export type SignupsUpdate = {
  email?: string;
};

// NEW: Add Insert and Update types for Profile
export type ProfilesInsert = {
    id: string;
    updated_at?: string;
    full_name?: string | null;
    avatar_url?: string | null;
}
export type ProfilesUpdate = {
    updated_at?: string;
    full_name?: string | null;
    avatar_url?: string | null;
}


// For typed Supabase client
// FIX: Renamed DbSchema to Database. Using a type alias for the schema is crucial for resolving Supabase client generic types.
export type Database = {
  public: {
    Tables: {
      profiles: {
          Row: Profile;
          Insert: ProfilesInsert;
          Update: ProfilesUpdate;
      };
      pins: {
        Row: SavedPin;
        // FIX: Replaced inline object with named type alias to fix global type resolution failure.
        Insert: PinsInsert;
        // FIX: Replaced inline object with named type alias to fix global type resolution failure.
        Update: PinsUpdate;
      };
      personal_places: {
        Row: PersonalPlace;
        // FIX: Replaced inline object with named type alias to fix global type resolution failure.
        Insert: PersonalPlacesInsert;
        // FIX: Replaced inline object with named type alias to fix global type resolution failure.
        Update: PersonalPlacesUpdate;
      };
      emergency_incidents: {
        Row: EmergencyIncident;
        // FIX: Replaced inline object with named type alias to fix global type resolution failure.
        Insert: EmergencyIncidentsInsert;
        // FIX: Replaced inline object with named type alias to fix global type resolution failure.
        Update: EmergencyIncidentsUpdate;
      };
      signups: {
        Row: Signup;
        // FIX: Replaced inline object with named type alias to fix global type resolution failure.
        Insert: SignupsInsert;
        // FIX: Replaced inline object with named type alias to fix global type resolution failure.
        Update: SignupsUpdate;
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
  };
}
