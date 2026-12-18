// Kaarya tables. All start with k_ so they live safely next to the website's own tables.
import {
  pgTable, serial, text, integer, boolean, timestamp, date, uniqueIndex, index,
} from "drizzle-orm/pg-core";

/* ---------- people ---------- */

export const users = pgTable("k_users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  image: text("image"), // small square photo as a data URL (resized in the browser)
  phone: text("phone"),
  designation: text("designation").notNull().default("Developer"),
  responsibility: text("responsibility"),
  canCreate: boolean("can_create").notNull().default(false), // create and assign stories
  canPerf: boolean("can_perf").notNull().default(false), // view team performance
  canAdmin: boolean("can_admin").notNull().default(false), // manage employees and roles
  active: boolean("active").notNull().default(true),
  timezone: text("timezone").notNull().default("Asia/Kolkata"),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const invites = pgTable("k_invites", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  designation: text("designation").notNull(),
  responsibility: text("responsibility"),
  canCreate: boolean("can_create").notNull().default(false),
  canPerf: boolean("can_perf").notNull().default(false),
  canAdmin: boolean("can_admin").notNull().default(false),
  token: text("token").notNull().unique(),
  invitedBy: integer("invited_by").references(() => users.id),
  expiresAt: timestamp("expires_at").notNull(),
  acceptedAt: timestamp("accepted_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const passwordResets = pgTable("k_password_resets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Signed-in browsers. The cookie holds a random token; only its hash is stored. */
export const sessions = pgTable("k_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* ---------- projects and sprints ---------- */

export const projects = pgTable("k_projects", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  nextNumber: integer("next_number").notNull().default(101),
  nextTask: integer("next_task").notNull().default(1),
  archived: boolean("archived").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** A project is split into teams; each team runs its own sprints. */
export const teams = pgTable("k_teams", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  leadId: integer("lead_id").references(() => users.id, { onDelete: "set null" }),
  color: text("color").notNull().default("#2563EB"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const teamMembers = pgTable("k_team_members", {
  id: serial("id").primaryKey(),
  teamId: integer("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
}, (t) => [uniqueIndex("k_team_user_uq").on(t.teamId, t.userId)]);

/** A milestone is achieved when all its stories (deliverables) are done. */
export const milestones = pgTable("k_milestones", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  dueDate: date("due_date").notNull(),
  ownerId: integer("owner_id").references(() => users.id, { onDelete: "set null" }),
  achievedAt: date("achieved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sprints = pgTable("k_sprints", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  goal: text("goal"),
  startDate: date("start_date"),
  endDate: date("end_date"),
  state: text("state").notNull().default("planned"), // planned | active | completed
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* ---------- stories (set by the boss) and tasks (added by each employee) ---------- */

export const stories = pgTable("k_stories", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  key: text("key").notNull().unique(), // SGT-101
  title: text("title").notNull(),
  statement: text("statement"), // As a …, I want … so that …
  description: text("description"),
  points: integer("points"),
  priority: text("priority").notNull().default("Medium"), // Highest | High | Medium | Low
  dueDate: date("due_date"),
  sprintId: integer("sprint_id").references(() => sprints.id, { onDelete: "set null" }),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
  milestoneId: integer("milestone_id").references(() => milestones.id, { onDelete: "set null" }),
  createdBy: integer("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [index("k_stories_project_idx").on(t.projectId), index("k_stories_sprint_idx").on(t.sprintId)]);

export const storyAssignees = pgTable("k_story_assignees", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
}, (t) => [uniqueIndex("k_story_user_uq").on(t.storyId, t.userId)]);

export const tasks = pgTable("k_tasks", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id, { onDelete: "cascade" }),
  key: text("key").notNull(), // T-12 (per project)
  ownerId: integer("owner_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description"),
  points: integer("points").notNull().default(1),
  status: text("status").notNull().default("inprogress"), // inprogress | review | done
  decision: text("decision"), // approved | changes | null
  decidedBy: integer("decided_by").references(() => users.id),
  decidedAt: timestamp("decided_at"),
  decisionNote: text("decision_note"),
  reviewerId: integer("reviewer_id").references(() => users.id, { onDelete: "set null" }),
  reviewRequestedAt: timestamp("review_requested_at"),
  changeRounds: integer("change_rounds").notNull().default(0),
  closedAt: timestamp("closed_at"),
  createdBy: integer("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [index("k_tasks_story_idx").on(t.storyId), index("k_tasks_owner_idx").on(t.ownerId)]);

export const comments = pgTable("k_comments", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").references(() => stories.id, { onDelete: "cascade" }),
  taskId: integer("task_id").references(() => tasks.id, { onDelete: "cascade" }),
  authorId: integer("author_id").notNull().references(() => users.id),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const files = pgTable("k_files", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").references(() => stories.id, { onDelete: "cascade" }),
  taskId: integer("task_id").references(() => tasks.id, { onDelete: "cascade" }),
  uploaderId: integer("uploader_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  data: text("data").notNull(), // base64; files are capped at 4 MB
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const links = pgTable("k_links", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").references(() => stories.id, { onDelete: "cascade" }),
  taskId: integer("task_id").references(() => tasks.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  addedBy: integer("added_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const activity = pgTable("k_activity", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id, { onDelete: "cascade" }),
  actorId: integer("actor_id").notNull().references(() => users.id),
  text: text("text").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const perfReviews = pgTable("k_perf_reviews", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sprintId: integer("sprint_id").references(() => sprints.id, { onDelete: "set null" }),
  rating: text("rating").notNull(), // Excellent | Good | Needs improvement
  note: text("note"),
  reviewerId: integer("reviewer_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* ---------- calendar and notifications ---------- */

export const events = pgTable("k_events", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  meetingUrl: text("meeting_url"),
  createdBy: integer("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const eventAttendees = pgTable("k_event_attendees", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  response: text("response").notNull().default("pending"), // pending | accepted | declined
}, (t) => [uniqueIndex("k_event_user_uq").on(t.eventId, t.userId)]);

export const notifications = pgTable("k_notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  title: text("title").notNull(),
  body: text("body"),
  url: text("url"),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("k_notifications_user_idx").on(t.userId)]);

export const pushSubscriptions = pgTable("k_push_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const notificationPrefs = pgTable("k_notification_prefs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  trigger: text("trigger").notNull(),
  inApp: boolean("in_app").notNull().default(true),
  email: boolean("email").notNull().default(true),
  push: boolean("push").notNull().default(true),
}, (t) => [uniqueIndex("k_pref_user_trigger_uq").on(t.userId, t.trigger)]);

