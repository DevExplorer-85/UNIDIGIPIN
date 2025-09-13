

import { createClient } from '@supabase/supabase-js';
// FIX: Use the 'Database' type which is the standard for Supabase and fixes type resolution.
import type { Database } from '../types';

// IMPORTANT: Replace with your own Supabase project details.
// You can find these in your Supabase project settings under "API".
const supabaseUrl = 'https://xssucdqqjhacqybwilqs.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhzc3VjZHFxamhhY3F5YndpbHFzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc3MTM1NTUsImV4cCI6MjA3MzI4OTU1NX0.r2MsH8--o6xuZZ4cdQRypZ2JNYKfzKecunOw0nIU13Y';

// In a real production app, these would be environment variables.
// For this project, you can paste them directly here.

// FIX: Use the 'Database' type which is the standard for Supabase and fixes type resolution.
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);