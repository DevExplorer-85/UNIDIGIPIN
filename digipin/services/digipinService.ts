

import { GoogleGenAI } from "@google/genai";
import { supabase } from './supabaseClient';
// FIX: Added Database to the import from types.ts to use for Supabase schema type inference.
import type { Place, SelectedPlaceData, User, SavedPin, EmergencyUnit, DispatchStatus, LogEntry, UnitType, UnitStatus, Json, Database } from '../types';
import type { User as SupabaseUser, Session } from '@supabase/supabase-js';

/*
 * Geohash implementation (MIT licensed)
 * from https://github.com/davetroy/geohash-js/blob/master/geohash.js
 * Adapted for TypeScript.
 */
const BITS = [16, 8, 4, 2, 1];
const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";
const NEIGHBORS: Record<string, { even: string; odd?: string }> = {
    right:  { even: "bc01fg45238967deuvhjyznpkmstqrwx" },
    left:   { even: "238967debc01fg45kmstqrwxuvhjyznp" },
    top:    { even: "p0r21436x8zb9dcf5h7kjnmqesgutwvy" },
    bottom: { even: "14365h7k9dcfesgutwvyp0r2xbz8kjnm" }
};
const BORDERS: Record<string, { even: string; odd?: string }> = {
    right:  { even: "bcfguvyz" },
    left:   { even: "0145hjnp" },
    top:    { even: "prxz" },
    bottom: { even: "028b" }
};

NEIGHBORS.bottom.odd = NEIGHBORS.left.even;
NEIGHBORS.top.odd = NEIGHBORS.right.even;
NEIGHBORS.left.odd = NEIGHBORS.bottom.even;
NEIGHBORS.right.odd = NEIGHBORS.top.even;

BORDERS.bottom.odd = BORDERS.left.even;
BORDERS.top.odd = BORDERS.right.even;
BORDERS.left.odd = BORDERS.bottom.even;
BORDERS.right.odd = BORDERS.top.even;


const encodeGeohash = (latitude: number, longitude: number, precision: number = 9): string => {
    let is_even = true;
    let lat: [number, number] = [-90.0, 90.0];
    let lon: [number, number] = [-180.0, 180.0];
    let bit = 0;
    let ch = 0;
    let geohash = "";

    while (geohash.length < precision) {
        let mid: number;
        if (is_even) {
            mid = (lon[0] + lon[1]) / 2;
            if (longitude > mid) {
                ch |= BITS[bit];
                lon[0] = mid;
            } else {
                lon[1] = mid;
            }
        } else {
            mid = (lat[0] + lat[1]) / 2;
            if (latitude > mid) {
                ch |= BITS[bit];
                lat[0] = mid;
            } else {
                lat[1] = mid;
            }
        }

        is_even = !is_even;

        if (bit < 4) {
            bit++;
        } else {
            geohash += BASE32[ch];
            bit = 0;
            ch = 0;
        }
    }
    return geohash;
};

const decodeGeohash = (geohash: string): { latitude: number; longitude: number; } => {
    let is_even = true;
    const lat_range: [number, number] = [-90.0, 90.0];
    const lon_range: [number, number] = [-180.0, 180.0];

    for (let i = 0; i < geohash.length; i++) {
        const c = geohash[i];
        const cd = BASE32.indexOf(c);
        for (let j = 0; j < 5; j++) {
            const mask = BITS[j];
            if (is_even) {
                if ((cd & mask) !== 0) {
                    lon_range[0] = (lon_range[0] + lon_range[1]) / 2;
                } else {
                    lon_range[1] = (lon_range[0] + lon_range[1]) / 2;
                }
            } else {
                if ((cd & mask) !== 0) {
                    lat_range[0] = (lat_range[0] + lat_range[1]) / 2;
                } else {
                    lat_range[1] = (lat_range[0] + lat_range[1]) / 2;
                }
            }
            is_even = !is_even;
        }
    }

    return {
        latitude: (lat_range[0] + lat_range[1]) / 2,
        longitude: (lon_range[0] + lon_range[1]) / 2,
    };
};


const makeDigiPINFromLatLon = (lat: number, lon: number): string => {
    const geohash = encodeGeohash(lat, lon, 9).toUpperCase();
    const checksumChar = (geohash.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 36).toString(36).toUpperCase();
    return `DP-${geohash}${checksumChar}`;
};

// --- Live API Functions using OpenStreetMap Nominatim ---

const NOMINATIM_HEADERS = { 'User-Agent': 'DigiPIN App/1.2 (digipin-dev@example.com)' };

export const geocodeByQuery = async (query: string): Promise<Place[]> => {
    if (!query.trim()) return [];
    const endpoint = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=5`;
    const response = await fetch(endpoint, { headers: NOMINATIM_HEADERS });
    if (!response.ok) throw new Error(`Network response was not ok: ${response.statusText}`);
    const data = await response.json();
    return data.map((result: any) => ({
        ...result,
        digiPin: makeDigiPINFromLatLon(parseFloat(result.lat), parseFloat(result.lon)),
    }));
};

export const generateForCoords = async (lat: number, lon: number): Promise<SelectedPlaceData> => {
    const endpoint = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`;
    let displayName = `Location at ${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    let placeData: Partial<SelectedPlaceData> = {};
    try {
        const response = await fetch(endpoint, { headers: NOMINATIM_HEADERS });
        if (response.ok) {
            const data = await response.json();
            if (data?.display_name) displayName = data.display_name;
            if (data?.type) placeData.type = data.type;
            if (data?.class) placeData.class = data.class;
            if (data?.address) placeData.address = data.address;
        }
    } catch (error) {
        console.error("Reverse geocoding failed:", error);
    }
    return { digiPin: makeDigiPINFromLatLon(lat, lon), displayName, lat: lat.toString(), lon: lon.toString(), ...placeData };
};

export const getLocationByDigiPIN = async (pin: string): Promise<SelectedPlaceData> => {
    if (!pin.startsWith('DP-') || pin.length !== 13) throw new Error('Invalid DigiPIN format.');
    const geohash = pin.substring(3, 12).toLowerCase();
    const { latitude, longitude } = decodeGeohash(geohash);
    return generateForCoords(latitude, longitude);
};

// --- Gemini Image Generation Service ---
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
export const imageGenerationService = {
    generateImageForPlace: async (placeName: string): Promise<string> => {
        try {
            const prompt = `A beautiful, high-quality, photorealistic image of the landmark: ${placeName}. Focus on the main subject, with a 16:9 cinematic aspect ratio.`;
            const response = await ai.models.generateImages({
                model: 'imagen-4.0-generate-001', prompt, config: { numberOfImages: 1, outputMimeType: 'image/jpeg', aspectRatio: '16:9' },
            });
            if (response.generatedImages?.[0]) {
                const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
                return `data:image/jpeg;base64,${base64ImageBytes}`;
            }
            throw new Error('No image was generated by the service.');
        } catch (error: any) {
            console.error("Image generation failed:", error);
            throw new Error('Failed to generate an AI image for this landmark.');
        }
    }
};

// --- New Authentication and Data Service using Supabase ---
export const authService = {
    // Helper to map Supabase user to our app's User type
    mapSupabaseUserToAppUser: (supabaseUser: SupabaseUser): User => ({
        id: supabaseUser.id,
        email: supabaseUser.email || '',
        name: supabaseUser.user_metadata?.full_name || supabaseUser.user_metadata?.name,
        pictureUrl: supabaseUser.user_metadata?.avatar_url || supabaseUser.user_metadata?.picture,
        createdAt: supabaseUser.created_at,
    }),

    logSignUp: async (user: SupabaseUser): Promise<void> => {
        try {
            const { data, error } = await supabase
                .from('signups')
                .select('user_id')
                .eq('user_id', user.id)
                .maybeSingle();

            if (error) {
                console.error('Error checking signups table:', error.message, error.details);
                return;
            }

            if (!data) {
                if (!user.email) {
                    console.warn('Could not log signup event because user email is missing from the session.');
                    return;
                }
                // FIX: Explicitly create and type the object to be inserted to help TypeScript resolve the correct overload for the `insert` method, preventing a 'never' type error.
                const newSignup: Database['public']['Tables']['signups']['Insert'] = {
                    user_id: user.id,
                    email: user.email,
                };
                // FIX: The Supabase client's type inference works more reliably when passing an array of objects to the `insert` method, even for a single record.
                const { error: insertError } = await supabase.from('signups').insert([newSignup]);

                if (insertError) {
                    console.error('Failed to log signup event to signups table. Error:', insertError.message, 'Details:', insertError.details, 'Hint:', insertError.hint);
                }
            }
        } catch (error: any) {
            console.error('An unexpected error occurred in logSignUp:', error.message || error);
        }
    },

    signup: async (email: string, pass: string): Promise<User> => {
        const { data, error } = await supabase.auth.signUp({ email, password: pass });
        if (error) throw error;
        if (!data.user) throw new Error('Signup succeeded but no user was returned.');
        return authService.mapSupabaseUserToAppUser(data.user);
    },

    login: async (email: string, pass: string): Promise<User> => {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
        if (!data.user) throw new Error('Login succeeded but no user was returned.');
        return authService.mapSupabaseUserToAppUser(data.user);
    },
    
    loginWithGoogle: async (): Promise<void> => {
        const { error } = await supabase.auth.signInWithOAuth({ provider: 'google' });
        if (error) throw error;
    },

    logout: async (): Promise<void> => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
    },

    getSession: () => supabase.auth.getSession(),
    
    onAuthStateChange: (callback: (event: string, session: Session | null) => void) => {
        return supabase.auth.onAuthStateChange(callback);
    },

    getCurrentUser: async (): Promise<User | null> => {
        const { data: { session } } = await supabase.auth.getSession();
        return session ? authService.mapSupabaseUserToAppUser(session.user) : null;
    },

    upsertProfile: async (user: SupabaseUser): Promise<void> => {
        try {
            const updates: Database['public']['Tables']['profiles']['Insert'] = {
                id: user.id,
                full_name: user.user_metadata.full_name || user.user_metadata.name || null,
                avatar_url: user.user_metadata.avatar_url || user.user_metadata.picture || null,
                updated_at: new Date().toISOString(),
            };

            // FIX: The Supabase client's type inference works more reliably when passing an array of objects to the `upsert` method, even for a single record.
            const { error } = await supabase.from('profiles').upsert([updates]);

            if (error) {
                console.error('Error upserting profile:', error.message);
                // We don't throw an error here to not break the login flow for the user.
                // It's a background process that can fail gracefully.
            }
        } catch (error: any) {
            console.error('An unexpected error occurred in upsertProfile:', error.message || error);
        }
    },
    
    savePin: async (pinData: SelectedPlaceData, user_id: string): Promise<SavedPin> => {
        // NOTE: Using an array with a single object for `insert` is a robust way
        // to ensure Supabase client's TypeScript types are inferred correctly.
        // FIX: Destructure 'pinData' to exclude the 'address' property, which is not part of the 'pins' table schema. This resolves a type mismatch that was causing the Supabase client's type inference to fail globally.
        const { address, ...pinToInsert } = pinData;
        // FIX: Sanitize the object to remove `undefined` properties, which are not valid JSON and can break Supabase type inference, causing a 'never' type error.
        const sanitizedRecord = JSON.parse(JSON.stringify({ ...pinToInsert, user_id }));
        const { data, error } = await supabase.from('pins').insert(sanitizedRecord).select().single();
        if (error) {
            console.error('Supabase error saving pin:', error);
            throw error;
        }
        return data as SavedPin;
    },
    
    getSavedPins: async (user_id: string): Promise<SavedPin[]> => {
        const { data, error } = await supabase.from('pins').select('*').eq('user_id', user_id).order('created_at', { ascending: false });
        if (error) throw error;
        return data;
    },

    deletePin: async (pinId: string): Promise<void> => {
        const { error } = await supabase.from('pins').delete().eq('id', pinId);
        if (error) throw error;
    },
    
    getPersonalPlaces: async (user_id: string): Promise<{ home?: SelectedPlaceData; work?: SelectedPlaceData }> => {
        const { data, error } = await supabase.from('personal_places').select('home, work').eq('user_id', user_id).single();
        if (error && error.code !== 'PGRST116') throw error; // Ignore 'no rows found' error
        return data || {};
    },

    setPersonalPlace: async (type: 'home' | 'work', placeData: SelectedPlaceData, user_id: string): Promise<void> => {
        // FIX: Build the record imperatively to avoid a union type from the conditional spread operator,
        // which can break Supabase's generic type resolution and cause 'never' type errors.
        const recordToUpsert: Database['public']['Tables']['personal_places']['Insert'] = {
            user_id: user_id,
            updated_at: new Date().toISOString(),
        };
        // FIX: Sanitize the `placeData` object to remove any `undefined` properties, which are not valid in JSON.
        // This is necessary because the `Json` type in `types.ts` no longer allows `undefined` values, a change
        // made to fix global Supabase type inference failures.
        const sanitizedPlaceData = JSON.parse(JSON.stringify(placeData));
        if (type === 'home') {
            recordToUpsert.home = sanitizedPlaceData;
        } else {
            recordToUpsert.work = sanitizedPlaceData;
        }

        // FIX: The Supabase client's type inference works more reliably when passing an array of objects to the `upsert` method, even for a single record. This resolves the 'never' type error.
        const { error } = await supabase.from('personal_places').upsert([recordToUpsert]);
        if (error) throw error;
    },
    
    clearPersonalPlace: async (type: 'home' | 'work', user_id: string): Promise<void> => {
        // FIX: Build the record imperatively to avoid a union type from the conditional spread operator,
        // which can break Supabase's generic type resolution and cause 'never' type errors.
        const recordToUpsert: Database['public']['Tables']['personal_places']['Insert'] = {
            user_id: user_id,
            updated_at: new Date().toISOString(),
        };
        if (type === 'home') {
            recordToUpsert.home = null;
        } else {
            recordToUpsert.work = null;
        }

        // FIX: The Supabase client's type inference works more reliably when passing an array of objects to the `upsert` method, even for a single record. This resolves the 'never' type error.
        const { error } = await supabase.from('personal_places').upsert([recordToUpsert]);
        if (error) throw error;
    },
};


// --- History Service (Remains local) ---
const HISTORY_KEY = 'digipin_history';
export const historyService = {
    getHistory: (): SelectedPlaceData[] => {
        const item = window.localStorage.getItem(HISTORY_KEY);
        return item ? JSON.parse(item) : [];
    },
    addToHistory: (place: SelectedPlaceData): SelectedPlaceData[] => {
        const currentHistory = historyService.getHistory();
        const filteredHistory = currentHistory.filter(p => p.digiPin !== place.digiPin);
        const newHistory = [place, ...filteredHistory].slice(0, 10);
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
        return newHistory;
    },
    clearHistory: (): void => window.localStorage.removeItem(HISTORY_KEY)
};


// --- Mock Emergency Response Service (India-specific) ---
const MOCK_UNITS_INDIA: EmergencyUnit[] = [
    { id: 'AMB-DL1', type: 'Ambulance', lat: 28.5665, lon: 77.2105, station: 'AIIMS Hospital, Delhi' },
    { id: 'ENG-DL1', type: 'Fire Truck', lat: 28.6324, lon: 77.2170, station: 'Delhi Fire Service HQ, CP' },
    { id: 'POL-DL1', type: 'Police', lat: 28.6328, lon: 77.2195, station: 'Connaught Place Police Station' },
];

const createLog = (message: string, type: LogEntry['type'] = 'info'): LogEntry => ({
    timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }), message, type,
});

export const emergencyResponseService = {
    logIncident: async (incidentData: { emergencyType: string; location: SelectedPlaceData }, user_id: string): Promise<void> => {
        // NOTE: Using an array with a single object for `insert` is a robust way
        // to ensure Supabase client's TypeScript types are inferred correctly.
        // FIX: Re-added `JSON.parse(JSON.stringify(...))` to sanitize the location data. This ensures that any `undefined` properties
        // on the `SelectedPlaceData` object are removed, making it compliant with the strict `Json` type required for the database schema
        // and fixing a global type inference failure in the Supabase client.
        const recordToInsert: Database['public']['Tables']['emergency_incidents']['Insert'] = {
            user_id,
            emergencyType: incidentData.emergencyType,
            location: JSON.parse(JSON.stringify(incidentData.location)),
        };
        // FIX: The Supabase client's type inference works more reliably when passing an array of objects to the `insert` method, even for a single record. This resolves the 'never' type error.
        const { error } = await supabase.from('emergency_incidents').insert([recordToInsert]);
        if (error) {
            console.error("Failed to log incident to Supabase:", error);
            throw error;
        }
    },
    async *startSimulation(incident: SelectedPlaceData, emergencyType: string, user: User | null): AsyncGenerator<Partial<DispatchStatus>> {
        const incidentLat = parseFloat(incident.lat);
        const incidentLon = parseFloat(incident.lon);
        let logs: LogEntry[] = [];
        
        if (user) {
            try {
                await this.logIncident({ emergencyType, location: incident }, user.id);
                logs.push(createLog('Incident logged to your account.', 'info'));
            } catch (error) {
                logs.push(createLog('Could not log incident. Continuing with dispatch.', 'warning'));
            }
        } else {
             logs.push(createLog('User not logged in, incident will not be saved to account.', 'info'));
        }

        logs.push(createLog(`CALL RECEIVED: ${emergencyType} Request`, 'warning'));
        yield { logs: [...logs] };

        await new Promise(res => setTimeout(res, 1500));
        logs.push(createLog('DISPATCHING NEAREST UNIT...'));
        yield { logs: [...logs], status: 'Dispatching' };

        const unitTypeMap: { [key: string]: UnitType } = { 'Ambulance': 'Ambulance', 'Firefighter': 'Fire Truck', 'Police': 'Police' };
        const requiredUnitType = unitTypeMap[emergencyType];
        let availableUnits = requiredUnitType ? MOCK_UNITS_INDIA.filter(u => u.type === requiredUnitType) : MOCK_UNITS_INDIA;
        if (availableUnits.length === 0) {
            logs.push(createLog(`No ${requiredUnitType} units available. Dispatching closest general unit.`, 'warning'));
            availableUnits = MOCK_UNITS_INDIA;
        }

        const closestUnit = availableUnits.reduce((closest, unit) => {
            const dist = Math.sqrt(Math.pow(unit.lat - incidentLat, 2) + Math.pow(unit.lon - incidentLon, 2));
            return dist < closest.dist ? { unit, dist } : closest;
        }, { unit: availableUnits[0], dist: Infinity }).unit;

        let eta = Math.floor(Math.random() * 6) + 8;

        await new Promise(res => setTimeout(res, 2000));
        logs.push(createLog(`UNIT ${closestUnit.id} (${closestUnit.type}) from ${closestUnit.station} DISPATCHED. INITIAL ETA: ${eta} MIN.`, 'info'));
        
        const route: [number, number][] = [[closestUnit.lat, closestUnit.lon], [(closestUnit.lat + incidentLat) / 2 + 0.01, (closestUnit.lon + incidentLon) / 2 - 0.01], [incidentLat, incidentLon]];
        yield { unit: closestUnit, logs: [...logs], route, eta, status: 'En Route' };
        
        while (eta > 0) {
            await new Promise(res => setTimeout(res, 2000 + Math.random() * 2500));
            eta = Math.max(0, eta - (Math.floor(Math.random() * 2) + 1));
            if (eta > 0) logs.push(createLog(`Unit progressing, new ETA: ${eta} min.`));
            yield { logs: [...logs], eta };
        }
        
        await new Promise(res => setTimeout(res, 2000));
        logs.push(createLog('UNIT HAS ARRIVED. STATUS: ON SCENE.', 'success'));
        yield { logs: [...logs], eta: 0, status: 'On Scene' };
    }
};