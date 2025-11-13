const { pgTable, text, timestamp, boolean, integer } = require('drizzle-orm/pg-core');

// Clubs table - multi-club support
const clubs = pgTable('clubs', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  address: text('address'),
  phone: text('phone'),
  email: text('email'),
  logo: text('logo'), // Logo URL/path
  status: text('status').notNull().default('active'), // active, inactive
  createdAt: timestamp('created_at').notNull().defaultNow(),
  createdBy: text('created_by'), // ID of super admin who created this club (references users.id)
});

// Users table - enhanced with multiple roles and profile info
const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  firstName: text('first_name'),
  lastName: text('last_name'),
  role: text('role').notNull().default('viewer'), // super_admin, club_admin, coach, player, viewer
  status: text('status').notNull().default('active'), // active, suspended, inactive
  clubId: text('club_id').references(() => clubs.id, { onDelete: 'set null' }), // References clubs table (nullable for super_admins)
  createdAt: timestamp('created_at').notNull().defaultNow(),
  lastLogin: timestamp('last_login'),
  createdBy: text('created_by').references(() => users.id, { onDelete: 'set null' }), // ID of user who created this account
});

// Courts table - courts within clubs
const courts = pgTable('courts', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull().references(() => clubs.id, { onDelete: 'cascade' }), // References clubs.id
  name: text('name').notNull(),
  courtNumber: text('court_number'),
  surfaceType: text('surface_type'), // e.g., "Artificial Grass", "Concrete", etc.
  status: text('status').notNull().default('active'), // active, maintenance, inactive
  description: text('description'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Cameras table - enhanced with club and court assignment
const cameras = pgTable('cameras', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  location: text('location'),
  clubId: text('club_id').references(() => clubs.id, { onDelete: 'set null' }), // References clubs.id
  courtId: text('court_id').references(() => courts.id, { onDelete: 'set null' }), // References courts.id
  rtspUrl: text('rtsp_url').notNull(),
  streamMode: text('stream_mode').notNull().default('local'),
  vpsStreamUrl: text('vps_stream_url'),
  vpsPushEndpoint: text('vps_push_endpoint'),
  status: text('status').notNull().default('offline'),
  addedAt: timestamp('added_at').notNull().defaultNow(),
  lastSeen: timestamp('last_seen'),
});

// Recordings table - with enhanced metadata
const recordings = pgTable('recordings', {
  id: text('id').primaryKey(),
  cameraId: text('camera_id').notNull().references(() => cameras.id, { onDelete: 'cascade' }),
  cameraName: text('camera_name').notNull(),
  clubId: text('club_id').references(() => clubs.id, { onDelete: 'set null' }), // Denormalized for faster queries
  courtId: text('court_id').references(() => courts.id, { onDelete: 'set null' }), // Denormalized for faster queries
  startTime: timestamp('start_time').notNull(),
  endTime: timestamp('end_time'),
  duration: integer('duration'),
  filePath: text('file_path').notNull(),
  fileName: text('file_name').notNull(),
  fileSize: integer('file_size'),
  shareLink: text('share_link'),
  tags: text('tags'), // Comma-separated tags for search
  description: text('description'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Activity Logs table - audit trail for admin actions
const activityLogs = pgTable('activity_logs', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), // Who performed the action
  userEmail: text('user_email').notNull(), // Denormalized for audit
  action: text('action').notNull(), // e.g., "user_created", "camera_deleted", "club_updated"
  resource: text('resource').notNull(), // e.g., "users", "cameras", "clubs"
  resourceId: text('resource_id'), // ID of the affected resource
  details: text('details'), // JSON string with additional details
  ipAddress: text('ip_address'),
  timestamp: timestamp('timestamp').notNull().defaultNow(),
});

// Court Sessions table - track when courts are active/in-use
const courtSessions = pgTable('court_sessions', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull().references(() => clubs.id, { onDelete: 'cascade' }), // References clubs.id
  courtId: text('court_id').notNull().references(() => courts.id, { onDelete: 'cascade' }), // References courts.id
  cameraId: text('camera_id').references(() => cameras.id, { onDelete: 'set null' }), // References cameras.id (nullable if camera removed)
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }), // References users.id (nullable for anonymous players)
  playerName: text('player_name'), // For anonymous players who scan QR and enter name
  startTime: timestamp('start_time').notNull().defaultNow(),
  endTime: timestamp('end_time'), // Null for active sessions
  lastActivity: timestamp('last_activity').notNull().defaultNow(), // Track last activity for auto-end
  duration: integer('duration'), // Duration in seconds, calculated when session ends
  status: text('status').notNull().default('active'), // active, completed, aborted
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

module.exports = {
  users,
  clubs,
  courts,
  cameras,
  recordings,
  activityLogs,
  courtSessions,
};
