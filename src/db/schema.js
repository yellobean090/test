const { pgTable, uuid, text, integer, timestamp, boolean, jsonb } = require('drizzle-orm/pg-core');

const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  name: text('name').notNull(),
  provider: text('provider').default('email'), // 'email' | 'google'
  providerId: text('provider_id'),
  credits: integer('credits').default(3).notNull(), // 3 free trial searches
  totalSearches: integer('total_searches').default(0).notNull(),
  lsCustomerId: text('ls_customer_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

const searches = pgTable('searches', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  location: text('location').notNull(),
  niche: text('niche').notNull(),
  count: integer('count').notNull(),
  results: jsonb('results').notNull(), // array of business objects
  creditsCost: integer('credits_cost').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

const creditTransactions = pgTable('credit_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  amount: integer('amount').notNull(), // positive = added, negative = used
  type: text('type').notNull(), // 'purchase' | 'search' | 'trial' | 'refund'
  description: text('description').notNull(),
  paymentId: text('payment_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

module.exports = { users, searches, creditTransactions };
