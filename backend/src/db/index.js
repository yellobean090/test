const postgres = require('postgres');
const { drizzle } = require('drizzle-orm/postgres-js');
const schema = require('./schema');

// Supabase uses a standard Postgres connection string
// Format: postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
const client = postgres(process.env.DATABASE_URL, { ssl: 'require' });
const db = drizzle(client, { schema });

module.exports = db;
