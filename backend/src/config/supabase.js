const { createClient } = require('@supabase/supabase-js');
const WebSocket = require('ws');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(
    supabaseUrl,
    supabaseKey,
    {
        realtime: {
            transport: WebSocket
        }
    }
);

console.log('Supabase client initialized successfully!');

module.exports = supabase;
