import { pgTable, text, timestamp, uuid, integer, decimal, boolean, jsonb, date, index, uniqueIndex, type AnyPgColumn } from "drizzle-orm/pg-core";

// Tabla de usuarios — identidad propia de la app (email + contraseña).
// Ids nuevos son uuid; las cuentas de la era Clerk conservan su id original.
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").unique(),
  displayName: text("display_name"),
  // ─── Perfil Social ─────────────────────────────────────────────────────────
  username: text("username").unique(),   // handle único p.ej. "ariel.forja" (min 3, max 30)
  avatarUrl: text("avatar_url"),         // URL de Cloudinary (actualizado post-upload directo)
  bio: text("bio"),                      // descripción corta, max 160 chars
  // ───────────────────────────────────────────────────────────────────────────
  role: text("role").notNull().default("athlete"), // 'athlete' | 'coach'
  coachId: text("coach_id").references((): AnyPgColumn => users.id), // null para coaches
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  passwordHash: text("password_hash"), // argon2id; null = cuenta migrada sin contraseña aun
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// Tokens de un solo uso enviados por correo (verificacion y reset de contraseña).
// Solo se guarda el hash sha256; el token real viaja en el enlace del correo.
export const emailTokens = pgTable("email_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  purpose: text("purpose").notNull(), // 'verify_email' | 'reset_password'
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("email_tokens_user_idx").on(t.userId),
]);

// Sesiones de auth propia: el refresh token viaja opaco en cookie httpOnly
// y aqui solo se guarda su hash (sha256). Rotacion en cada refresh; revocable.
export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  refreshTokenHash: text("refresh_token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("sessions_user_idx").on(t.userId),
]);

// Cuestionario de Evaluacion Inicial — una sola vez por usuario al crear cuenta.
// Secciones en jsonb para poder iterar preguntas sin migraciones; `version`
// indica que set de preguntas respondio cada quien.
export const intakeForms = pgTable("intake_forms", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  version: integer("version").notNull().default(1),
  goals: jsonb("goals").notNull(),         // objetivos y motivacion
  health: jsonb("health").notNull(),       // salud y estado fisico
  lifestyle: jsonb("lifestyle").notNull(), // habitos de vida y nutricion
  availability: jsonb("availability").notNull(), // disponibilidad y preferencias
  submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }), // cuando el coach lo reviso
});

// Tabla de ejercicios. Incluye el catalogo importado de
// github.com/hasaneyldrm/exercises-dataset (1,324 ejercicios con GIF de
// tecnica e instrucciones en español; medios © Gym Visual, con atribucion).
export const exercises = pgTable("exercises", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  muscleGroup: text("muscle_group").notNull(), // 'chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'full_body', 'cardio'
  equipment: text("equipment"),
  instructions: text("instructions"),
  // Catalogo de tecnica (rutas relativas al CDN, ver constants/exerciseMedia)
  sourceId: text("source_id").unique(), // id del dataset; NULL = creado en la app
  gifUrl: text("gif_url"),
  imageUrl: text("image_url"),
  bodyPart: text("body_part"),
  target: text("target"),
  secondaryMuscles: jsonb("secondary_muscles").notNull().default([]),
  instructionSteps: jsonb("instruction_steps").notNull().default([]), // pasos en español
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// Tabla de sesiones de workout (anteriormente 'workouts' en algunos contextos, unificamos a workout_sessions)
export const workoutSessions = pgTable("workout_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  programId: uuid("program_id"),
  name: text("name").notNull(),
  date: date("date").notNull(), // Añadido para compatibilidad con la lógica anterior
  weekNumber: integer("week_number"), // Añadido para compatibilidad
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  durationMinutes: integer("duration_minutes"),
  overallRpe: integer("overall_rpe"), // Añadido para compatibilidad
  completed: boolean("completed").default(false), // Añadido para compatibilidad
  notes: text("notes"),
  analysisSummary: text("analysis_summary"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("workout_sessions_user_started_idx").on(t.userId, t.startedAt),
  index("workout_sessions_user_date_idx").on(t.userId, t.date),
]);

// Tabla de sets
export const workoutSets = pgTable("workout_sets", {
  id: uuid("id").primaryKey().defaultRandom(),
  workoutSessionId: uuid("workout_session_id")
    .references(() => workoutSessions.id, { onDelete: "cascade" })
    .notNull(),
  exerciseId: uuid("exercise_id")
    .references(() => exercises.id, { onDelete: "cascade" })
    .notNull(),
  setNumber: integer("set_number").notNull(),
  reps: integer("reps").notNull(),
  weightKg: decimal("weight_kg", { precision: 5, scale: 2 }),
  restSeconds: integer("rest_seconds"),
  rpe: integer("rpe"),
  completed: boolean("completed").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("workout_sets_session_idx").on(t.workoutSessionId),
  index("workout_sets_exercise_idx").on(t.exerciseId),
]);

// Tabla de templates de workout
export const workoutTemplates = pgTable("workout_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  exercises: jsonb("exercises").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("workout_templates_user_idx").on(t.userId),
]);

// Tabla de programas de entrenamiento (Mesociclos)
export const trainingPrograms = pgTable("training_programs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id"), // NULL si es un "Master Template" global
  name: text("name").notNull(),
  description: text("description"),
  
  // Metadatos Técnicos
  level: text("level"), // 'Beginner', 'Intermediate', 'Advanced', 'Elite'
  splitType: text("split_type"), // 'PPL', 'Arnold', 'UpperLower', 'FullBody', 'BroSplit'
  focus: text("focus"), // 'Hypertrophy', 'Strength', 'Powerbuilding', 'WeakPoint'
  
  durationWeeks: integer("duration_weeks").default(8),
  currentWeek: integer("current_week").default(1),
  active: boolean("active").default(false),
  isMaster: boolean("is_master").default(false), // Indica si es de la "Biblioteca de Hierro"
  createdBy: text("created_by"), // coach autor; NULL para plantillas maestras del seed

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("training_programs_user_active_idx").on(t.userId, t.active),
]);

// Dias de un programa (0=Dom ... 6=Sab). Los dias de descanso se guardan con isRest.
export const programDays = pgTable("program_days", {
  id: uuid("id").primaryKey().defaultRandom(),
  programId: uuid("program_id")
    .references(() => trainingPrograms.id, { onDelete: "cascade" })
    .notNull(),
  dayNumber: integer("day_number").notNull(), // 0-6, indexado como Date.getDay()
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  isRest: boolean("is_rest").notNull().default(false),
}, (t) => [
  index("program_days_program_idx").on(t.programId),
]);

// Prescripcion de ejercicios de cada dia
export const programExercises = pgTable("program_exercises", {
  id: uuid("id").primaryKey().defaultRandom(),
  programDayId: uuid("program_day_id")
    .references(() => programDays.id, { onDelete: "cascade" })
    .notNull(),
  order: integer("order").notNull(),
  name: text("name").notNull(),
  muscleGroup: text("muscle_group").notNull(),
  targetSets: integer("target_sets").notNull(),
  repRange: text("rep_range").notNull(),
  rirTarget: integer("rir_target"),
  notes: text("notes"),
}, (t) => [
  index("program_exercises_day_idx").on(t.programDayId),
]);

// Tabla de medidas corporales (Expandida para Hypertrofia)
export const bodyMeasurements = pgTable("body_measurements", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  
  // Composición Básica
  weightKg: decimal("weight_kg", { precision: 5, scale: 2 }).notNull(),
  bodyFatPercentage: decimal("body_fat_percentage", { precision: 4, scale: 2 }),
  
  // Tren Superior
  neckCm: decimal("neck_cm", { precision: 5, scale: 2 }),
  shouldersCm: decimal("shoulders_cm", { precision: 5, scale: 2 }),
  chestCm: decimal("chest_cm", { precision: 5, scale: 2 }),
  
  // Brazos (Simetría)
  armLeftCm: decimal("arm_left_cm", { precision: 5, scale: 2 }),
  armRightCm: decimal("arm_right_cm", { precision: 5, scale: 2 }),
  forearmLeftCm: decimal("forearm_left_cm", { precision: 5, scale: 2 }),
  forearmRightCm: decimal("forearm_right_cm", { precision: 5, scale: 2 }),
  
  // Tronco y Cadera
  waistCm: decimal("waist_cm", { precision: 5, scale: 2 }),
  hipsCm: decimal("hips_cm", { precision: 5, scale: 2 }),
  
  // Piernas (Simetría)
  thighLeftCm: decimal("thigh_left_cm", { precision: 5, scale: 2 }),
  thighRightCm: decimal("thigh_right_cm", { precision: 5, scale: 2 }),
  calfLeftCm: decimal("calf_left_cm", { precision: 5, scale: 2 }),
  calfRightCm: decimal("calf_right_cm", { precision: 5, scale: 2 }),
  
  // Biofeedback (1-10)
  sleepQuality: integer("sleep_quality"),
  energyLevel: integer("energy_level"),
  stressLevel: integer("stress_level"),

  // Foto de progreso (base64 comprimida client-side)
  photoUrl: text("photo_url"),

  measuredAt: timestamp("measured_at", { withTimezone: true }).defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("body_measurements_user_measured_idx").on(t.userId, t.measuredAt),
]);

// Plan alimenticio asignado por el entrenador a un atleta
export const mealPlans = pgTable("meal_plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdBy: text("created_by").notNull(), // coach
  assignedTo: text("assigned_to")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(), // atleta
  name: text("name").notNull(),
  notes: text("notes"),
  active: boolean("active").notNull().default(true),
  // Metas diarias del plan (sincronizan nutrition_targets al guardar)
  calories: integer("calories").notNull(),
  proteinG: integer("protein_g").notNull(),
  carbsG: integer("carbs_g").notNull(),
  fatsG: integer("fats_g").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("meal_plans_assigned_active_idx").on(t.assignedTo, t.active),
]);

// Comidas del plan, agrupadas por franja del dia
export const mealPlanMeals = pgTable("meal_plan_meals", {
  id: uuid("id").primaryKey().defaultRandom(),
  mealPlanId: uuid("meal_plan_id")
    .references(() => mealPlans.id, { onDelete: "cascade" })
    .notNull(),
  slot: text("slot").notNull(), // 'desayuno' | 'almuerzo' | 'comida' | 'cena' | 'snack'
  order: integer("order").notNull(),
  name: text("name").notNull(),
  // [{ name, qty, unit }] — unit: pza | g | kg | ml | l | taza | cda | cdta | scoop
  ingredients: jsonb("ingredients").notNull().default([]),
  description: text("description"), // preparacion / notas
  calories: decimal("calories", { precision: 7, scale: 2 }).notNull(),
  proteinG: decimal("protein_g", { precision: 6, scale: 2 }),
  carbsG: decimal("carbs_g", { precision: 6, scale: 2 }),
  fatsG: decimal("fats_g", { precision: 6, scale: 2 }),
}, (t) => [
  index("meal_plan_meals_plan_idx").on(t.mealPlanId),
]);

// Tabla de logs de nutrición
export const nutritionLogs = pgTable("nutrition_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  mealName: text("meal_name").notNull(),
  calories: decimal("calories", { precision: 7, scale: 2 }).notNull(),
  proteinG: decimal("protein_g", { precision: 6, scale: 2 }),
  carbsG: decimal("carbs_g", { precision: 6, scale: 2 }),
  fatsG: decimal("fats_g", { precision: 6, scale: 2 }),
  // Comida del plan que registra; NULL = registro libre (fuera del plan)
  mealPlanMealId: uuid("meal_plan_meal_id").references(() => mealPlanMeals.id, { onDelete: "set null" }),
  loggedAt: timestamp("logged_at", { withTimezone: true }).defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("nutrition_logs_user_logged_idx").on(t.userId, t.loggedAt),
]);

// Tabla de objetivos nutricionales (Metas diarias)
export const nutritionTargets = pgTable("nutrition_targets", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  calories: integer("calories").notNull().default(2500),
  proteinG: integer("protein_g").notNull().default(180),
  carbsG: integer("carbs_g").notNull().default(300),
  fatsG: integer("fats_g").notNull().default(70),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("nutrition_targets_user_active_idx").on(t.userId, t.active),
]);

// Tabla de comidas frecuentes (Staples)
export const nutritionStaples = pgTable("nutrition_staples", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  calories: decimal("calories", { precision: 7, scale: 2 }).notNull(),
  proteinG: decimal("protein_g", { precision: 6, scale: 2 }),
  carbsG: decimal("carbs_g", { precision: 6, scale: 2 }),
  fatsG: decimal("fats_g", { precision: 6, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("nutrition_staples_user_idx").on(t.userId),
]);

// Listas de supermercado
export const shoppingLists = pgTable("shopping_lists", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  type: text("type").notNull(), // 'week' | 'month'
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// Artículos de la lista de supermercado
export const shoppingListItems = pgTable("shopping_list_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  listId: uuid("list_id")
    .references(() => shoppingLists.id, { onDelete: "cascade" })
    .notNull(),
  name: text("name").notNull(),
  quantity: decimal("quantity", { precision: 8, scale: 2 }).notNull(),
  unit: text("unit"),
  category: text("category").notNull().default("Otros"),
  isChecked: boolean("is_checked").notNull().default(false),
});

// ─── Sistema Social ───────────────────────────────────────────────────────────

// Amistades mutuas entre atletas.
// Una sola fila por par (requesterId, addresseeId); siempre requesterId < addresseeId
// no aplica aquí porque el requester puede ser cualquiera — usamos unique en el par.
// status: 'pending' | 'accepted' | 'blocked'
export const friendships = pgTable("friendships", {
  id: uuid("id").primaryKey().defaultRandom(),
  requesterId: text("requester_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  addresseeId: text("addressee_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  status: text("status").notNull().default("pending"), // 'pending' | 'accepted' | 'blocked'
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  uniqueIndex("friendships_pair_uniq").on(t.requesterId, t.addresseeId),
  index("friendships_addressee_status_idx").on(t.addresseeId, t.status),
]);

// Records personales de cada atleta por ejercicio.
// Se actualiza automáticamente cuando un set supera el estimatedMax anterior.
// estimatedMax usa la fórmula Epley: weight * (1 + reps / 30)
export const personalRecords = pgTable("personal_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  exerciseId: uuid("exercise_id")
    .references(() => exercises.id, { onDelete: "cascade" })
    .notNull(),
  weightKg: decimal("weight_kg", { precision: 6, scale: 2 }).notNull(),
  reps: integer("reps").notNull(),
  estimatedMax: decimal("estimated_max", { precision: 6, scale: 2 }).notNull(), // 1RM estimado
  achievedAt: timestamp("achieved_at", { withTimezone: true }).notNull(),
  workoutSetId: uuid("workout_set_id").references(() => workoutSets.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  uniqueIndex("personal_records_user_exercise_uniq").on(t.userId, t.exerciseId),
]);

// Tabla base para el futuro sistema de rangos por ejercicio.
// Se crea ahora vacía; los valores concretos se añaden en una segunda fase
// con datos reales de los atletas.
// tier: 'iron' | 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond'
export const exerciseRankTiers = pgTable("exercise_rank_tiers", {
  id: uuid("id").primaryKey().defaultRandom(),
  exerciseId: uuid("exercise_id")
    .references(() => exercises.id, { onDelete: "cascade" })
    .notNull(),
  gender: text("gender").notNull().default("all"), // 'male' | 'female' | 'all'
  tier: text("tier").notNull(), // 'iron' | 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond'
  minWeightKg: decimal("min_weight_kg", { precision: 6, scale: 2 }).notNull(), // 1RM mínimo para este tier
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});
