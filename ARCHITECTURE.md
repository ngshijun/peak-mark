# Peak Mark Study Platform - Architecture & Implementation Plan

## Table of Contents

1. [Overview](#overview)
2. [Database Schema](#database-schema)
3. [Frontend Architecture](#frontend-architecture)
4. [Key Technical Decisions](#key-technical-decisions)
5. [Design Principles](#design-principles)
6. [Implementation Phases](#implementation-phases)
7. [Technology Stack](#technology-stack)
8. [Future Expansion](#future-expansion)

---

## Overview

Peak Mark is a comprehensive study platform supporting three user roles:
- **Admin**: Creates curriculum (grades → subjects → topics) and question banks
- **Parent**: Monitors linked students' progress and performance
- **Student**: Practices topics through 10-question sessions with immediate feedback

### Core Features

- **Question Types**: Multiple Choice (including True/False) and Fill-in-the-Blank
- **Session Management**: Saved and resumable with per-question timing
- **Feedback**: Immediate feedback after each question
- **User Relationships**: 1 Parent → N Students (bidirectional invitations)
- **Grade Filtering**: Students only see subjects for their current grade level (Year 1-6)

### Security & Data Integrity

This architecture enforces critical security measures at the database level:

1. **Grade-Level Access Control**: RLS policies on `subjects` and `topics` tables ensure students can only access content for their assigned grade level (stored as `grade_level` INTEGER 1-6 in profiles), even if they bypass the UI and call Supabase directly. The policies join through `grade_levels.display_order` to match the student's grade.

2. **Single Parent Constraint**: The `parent_student_links` table has a `UNIQUE(student_id)` constraint plus RLS policy to prevent race conditions where a student could be linked to multiple parents simultaneously.

3. **Session Persistence**: The new `session_questions` table persists the 10-question set when a session starts, enabling proper resume functionality. Without this, unanswered questions would be lost since `session_answers` only stores answered questions.

4. **Session Integrity**: A composite foreign key constraint on `session_answers(session_id, question_id)` references `session_questions(session_id, question_id)`, preventing students from submitting answers to questions that aren't part of their session. This blocks score inflation by answering cherry-picked question IDs.

5. **True Randomization**: Questions are selected using PostgreSQL's `random()` function rather than client-side shuffling, ensuring students get different question sets across the entire bank instead of the same subset.

---

## Database Schema

### Overview

All tables stored in Supabase PostgreSQL with Row Level Security (RLS) policies.

### Core Tables

#### 1. **profiles**
Created on first login (NOT on signup).

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'parent', 'student')),
  full_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  grade_level INTEGER, -- Only for students: 1-6 (Year 1 - Year 6), set during profile setup
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**RLS Policies**:
- SELECT: Users view own profile + linked students (parents)
- INSERT: Users can create own profile (`id = auth.uid()`)
- UPDATE: Users can update own profile only

---

#### 2. **parent_student_links**
Bidirectional relationship: 1 parent → N students, 1 student → 1 parent.

```sql
CREATE TABLE parent_student_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(parent_id, student_id),
  UNIQUE(student_id), -- Enforce 1 student → 1 parent at database level
  CONSTRAINT different_users CHECK (parent_id != student_id)
);
```

**RLS Policies**:
- SELECT: Parent sees own links, student sees own links
  ```sql
  CREATE POLICY "Users see their own links"
  ON parent_student_links FOR SELECT
  USING (parent_id = auth.uid() OR student_id = auth.uid());
  ```
- INSERT: Student accepting invitation creates link (with validation)
  ```sql
  CREATE POLICY "Students can accept invitations"
  ON parent_student_links FOR INSERT
  WITH CHECK (
    student_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'student'
    ) AND
    NOT EXISTS (
      SELECT 1 FROM parent_student_links
      WHERE student_id = auth.uid()
    )
  );
  ```
- DELETE: Either party can remove link
  ```sql
  CREATE POLICY "Either party can remove link"
  ON parent_student_links FOR DELETE
  USING (parent_id = auth.uid() OR student_id = auth.uid());
  ```

---

#### 3. **invitations**
Parent-student invitation system.

```sql
CREATE TABLE invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  to_email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('parent', 'student')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),
  token UUID DEFAULT gen_random_uuid(),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**RLS Policies**:
- INSERT: Any authenticated user (for sending)
- SELECT: Recipient (by `to_email`) + sender
- UPDATE: Recipient only (for accepting/rejecting)

---

#### 4. **grade_levels**
Represents academic grade levels.

```sql
CREATE TABLE grade_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE, -- e.g., "Grade 5", "Year 10"
  display_order INTEGER NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**RLS Policies**:
- SELECT: All authenticated users
- INSERT/UPDATE/DELETE: Admin only

---

#### 5. **subjects**
Subjects within grade years.

```sql
CREATE TABLE subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grade_level_id UUID NOT NULL REFERENCES grade_levels(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- e.g., "Mathematics", "Science"
  icon TEXT, -- Icon name or URL
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(grade_level_id, name)
);
```

**RLS Policies**:
- SELECT:
  - Admins and Parents: All subjects (no restriction)
  - Students: Only subjects matching their grade_level (via grade_levels.display_order)
  ```sql
  CREATE POLICY "Students see only their grade year subjects"
  ON subjects FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (
        profiles.role IN ('admin', 'parent')
        OR (
          profiles.role = 'student' AND
          EXISTS (
            SELECT 1 FROM grade_levels
            WHERE grade_levels.id = subjects.grade_level_id
            AND grade_levels.display_order = profiles.grade_level
          )
        )
      )
    )
  );
  ```
- INSERT/UPDATE/DELETE: Admin only

---

#### 6. **topics**
Topics within subjects.

```sql
CREATE TABLE topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- e.g., "Fractions", "Photosynthesis"
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(subject_id, name)
);
```

**RLS Policies**:
- SELECT:
  - Admins and Parents: All topics (no restriction)
  - Students: Only topics whose subject matches their grade_level (via grade_levels.display_order)
  ```sql
  CREATE POLICY "Students see only their grade year topics"
  ON topics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      JOIN subjects ON subjects.id = topics.subject_id
      JOIN grade_levels ON grade_levels.id = subjects.grade_level_id
      WHERE profiles.id = auth.uid()
      AND (
        profiles.role IN ('admin', 'parent')
        OR (profiles.role = 'student' AND grade_levels.display_order = profiles.grade_level)
      )
    )
  );
  ```
- INSERT/UPDATE/DELETE: Admin only

---

#### 7. **questions**
Question bank (MCQ and Fill-in-the-Blank).

```sql
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('multiple_choice', 'fill_in_blank')),
  question_text TEXT NOT NULL,

  -- For multiple_choice: array of options (e.g., ["True", "False"] or ["A", "B", "C", "D"])
  -- For fill_in_blank: null or empty array
  options JSONB DEFAULT '[]'::jsonb,

  -- For multiple_choice: index of correct option (e.g., "0" for first option)
  -- For fill_in_blank: exact correct answer (e.g., "5")
  correct_answer TEXT NOT NULL,

  -- For fill_in_blank: alternative accepted answers (e.g., ["five", "Five"])
  -- For multiple_choice: null or empty array
  accepted_answers JSONB DEFAULT '[]'::jsonb,

  explanation TEXT, -- Optional, shown in immediate feedback
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Note**: No `difficulty` column. True/False questions are MCQ with 2 options.

**RLS Policies**:
- SELECT: All authenticated users (students need questions)
- INSERT/UPDATE/DELETE: Admin only

---

#### 8. **practice_sessions**
Student practice sessions (10 questions per session).

```sql
CREATE TABLE practice_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES topics(id),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  total_score INTEGER, -- Calculated: count of correct answers
  total_time_seconds INTEGER -- Sum of all time_spent_seconds
);
```

**RLS Policies**:
- SELECT: Student (own sessions), Parents (linked students' sessions), Admin (all)
  ```sql
  CREATE POLICY "Students see own sessions"
  ON practice_sessions FOR SELECT
  USING (student_id = auth.uid());

  CREATE POLICY "Parents see linked students sessions"
  ON practice_sessions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_student_links
      WHERE parent_id = auth.uid() AND student_id = practice_sessions.student_id
    )
  );

  CREATE POLICY "Admins see all sessions"
  ON practice_sessions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
  ```
- INSERT/UPDATE: Student (own sessions only)
  ```sql
  CREATE POLICY "Students manage own sessions"
  ON practice_sessions FOR INSERT
  WITH CHECK (student_id = auth.uid());

  CREATE POLICY "Students update own sessions"
  ON practice_sessions FOR UPDATE
  USING (student_id = auth.uid());
  ```

---

#### 9. **session_questions**
Persists the 10-question set for each session (enables resume functionality).

```sql
CREATE TABLE session_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES practice_sessions(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id),
  question_order INTEGER NOT NULL CHECK (question_order BETWEEN 1 AND 10),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, question_order),
  UNIQUE(session_id, question_id) -- Prevent duplicate questions in same session
);
```

**RLS Policies**:
- SELECT: Same as practice_sessions (students see own, parents see linked students)
  ```sql
  CREATE POLICY "Students see own session questions"
  ON session_questions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM practice_sessions
      WHERE practice_sessions.id = session_questions.session_id
      AND practice_sessions.student_id = auth.uid()
    )
  );

  CREATE POLICY "Parents see linked students session questions"
  ON session_questions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM practice_sessions
      JOIN parent_student_links ON parent_student_links.student_id = practice_sessions.student_id
      WHERE practice_sessions.id = session_questions.session_id
      AND parent_student_links.parent_id = auth.uid()
    )
  );

  CREATE POLICY "Admins see all session questions"
  ON session_questions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
  ```
- INSERT: Student (when creating session)
  ```sql
  CREATE POLICY "Students create session questions"
  ON session_questions FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM practice_sessions
      WHERE practice_sessions.id = session_questions.session_id
      AND practice_sessions.student_id = auth.uid()
    )
  );
  ```

---

#### 10. **session_answers**
Answers for each question in a session.

```sql
CREATE TABLE session_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES practice_sessions(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id),
  question_order INTEGER NOT NULL CHECK (question_order BETWEEN 1 AND 10),
  student_answer TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  time_spent_seconds INTEGER NOT NULL, -- Per-question timing
  answered_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, question_id),
  -- Integrity constraint: question_id must exist in session_questions for this session
  FOREIGN KEY (session_id, question_id) REFERENCES session_questions(session_id, question_id)
);

-- Required composite index on session_questions for FK constraint
CREATE UNIQUE INDEX idx_session_questions_composite
ON session_questions(session_id, question_id);
```

**RLS Policies**:
- SELECT: Same as `practice_sessions`
  ```sql
  CREATE POLICY "Students see own session answers"
  ON session_answers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM practice_sessions
      WHERE practice_sessions.id = session_answers.session_id
      AND practice_sessions.student_id = auth.uid()
    )
  );

  CREATE POLICY "Parents see linked students session answers"
  ON session_answers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM practice_sessions
      JOIN parent_student_links ON parent_student_links.student_id = practice_sessions.student_id
      WHERE practice_sessions.id = session_answers.session_id
      AND parent_student_links.parent_id = auth.uid()
    )
  );

  CREATE POLICY "Admins see all session answers"
  ON session_answers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
  ```
- INSERT: Student (for own sessions only, question must be in session_questions)
  ```sql
  CREATE POLICY "Students create session answers"
  ON session_answers FOR INSERT
  WITH CHECK (
    -- Student owns the session
    EXISTS (
      SELECT 1 FROM practice_sessions
      WHERE practice_sessions.id = session_answers.session_id
      AND practice_sessions.student_id = auth.uid()
    )
    AND
    -- Question is part of this session's question set
    EXISTS (
      SELECT 1 FROM session_questions
      WHERE session_questions.session_id = session_answers.session_id
      AND session_questions.question_id = session_answers.question_id
    )
  );
  ```

---

### Database Functions

#### Calculate Current Grade Level
```sql
CREATE OR REPLACE FUNCTION calculate_grade_level(dob DATE)
RETURNS INTEGER AS $$
DECLARE
  current_age INTEGER;
BEGIN
  current_age := EXTRACT(YEAR FROM AGE(dob));
  -- Assuming Grade 1 starts at age 6, Grade 2 at age 7, etc.
  -- Returns 1-6 for Year 1 to Year 6
  RETURN GREATEST(1, LEAST(6, current_age - 5));
END;
$$ LANGUAGE plpgsql;
```

---

## Frontend Architecture

### Layered Architecture

```
┌─────────────────────────────────────────┐
│   Components (Presentation Layer)       │ ← Shadcn UI + Tailwind
├─────────────────────────────────────────┤
│   Composables (Business Logic)          │ ← useAuth, useSession, etc.
├─────────────────────────────────────────┤
│   Services (Data Access Layer)          │ ← Supabase API calls
├─────────────────────────────────────────┤
│   Stores (State Management)             │ ← Pinia stores
└─────────────────────────────────────────┘
```

### Directory Structure

```
src/
├── components/
│   ├── ui/                           # Shadcn components
│   │   ├── button.vue
│   │   ├── card.vue
│   │   ├── input.vue
│   │   ├── select.vue
│   │   ├── dialog.vue
│   │   ├── table.vue
│   │   └── ... (other shadcn components)
│   │
│   ├── layout/
│   │   ├── AppLayout.vue             # Root layout with auth check + profile creation
│   │   ├── AdminLayout.vue           # Sidebar: Curriculum, Questions, Users
│   │   ├── ParentLayout.vue          # Sidebar: Students, Progress
│   │   └── StudentLayout.vue         # Sidebar: Practice, History, Profile
│   │
│   ├── auth/
│   │   ├── SignupForm.vue            # DOB picker, role (PARENT/STUDENT only)
│   │   ├── LoginForm.vue             # Email + password
│   │   └── ProfileSetup.vue          # First-login: create profile + set grade_level
│   │
│   ├── admin/
│   │   ├── CurriculumTree.vue        # Hierarchical Grade → Subject → Topic
│   │   ├── GradeYearManager.vue      # CRUD grade years
│   │   ├── SubjectManager.vue        # CRUD subjects per grade
│   │   ├── TopicManager.vue          # CRUD topics per subject
│   │   ├── QuestionBuilder.vue       # Unified builder for MCQ + Fill-in-blank
│   │   │   ├── MCQEditor.vue         # Multiple choice (2+ options)
│   │   │   └── FillBlankEditor.vue   # Text input + accepted answers
│   │   └── QuestionBankTable.vue     # Filterable table (topic, type)
│   │
│   ├── student/
│   │   ├── SubjectGrid.vue           # Shows subjects for student's grade_level only
│   │   ├── TopicList.vue             # Topics under selected subject
│   │   ├── SessionView.vue           # 10-question practice UI
│   │   ├── QuestionRenderer.vue      # Switches between MCQ/FillBlank
│   │   │   ├── MCQQuestion.vue       # Radio buttons for options
│   │   │   └── FillBlankQuestion.vue # Text input with validation
│   │   ├── QuestionTimer.vue         # Per-question timer
│   │   ├── ImmediateFeedback.vue     # Correct/Wrong + Explanation
│   │   └── SessionSummary.vue        # End-of-session: score, time, review
│   │
│   └── parent/
│       ├── InviteStudentDialog.vue   # Email input + send invitation
│       ├── PendingInvitations.vue    # List sent invitations (status)
│       ├── StudentCardGrid.vue       # Linked students with progress
│       ├── StudentDetailView.vue     # Individual student's sessions
│       └── SessionHistoryTable.vue   # Date, topic, score, time breakdown
│
├── composables/
│   ├── useAuth.ts                    # Signup (DOB, parent/student), login, logout
│   ├── useProfile.ts                 # Get/create/update profile, grade_level
│   ├── useCurriculum.ts              # Fetch grade_levels/subjects/topics (cached)
│   ├── useQuestions.ts               # CRUD questions (admin only)
│   ├── useSession.ts                 # Start, fetch questions, resume sessions
│   ├── useSessionAnswer.ts           # Submit answer + time, check correctness
│   ├── useInvitations.ts             # Send/accept/reject invites
│   ├── useTimer.ts                   # Track time_spent_seconds per question
│   └── useStudentFilter.ts           # Filter subjects/topics by grade_level
│
├── services/
│   ├── supabase.ts                   # Supabase client singleton
│   ├── auth.service.ts               # Auth wrapper (signup, login, session)
│   ├── profile.service.ts            # Profile CRUD (check exists, create on login)
│   ├── curriculum.service.ts         # Grade/Subject/Topic API
│   ├── question.service.ts           # Question CRUD with type handling
│   ├── session.service.ts            # Session + Answer API with RLS
│   ├── invitation.service.ts         # Parent-student linking
│   └── validation.service.ts         # Answer validation logic
│
├── stores/
│   ├── auth.store.ts                 # User profile + role (reactive)
│   ├── curriculum.store.ts           # Cached curriculum tree (normalized)
│   └── session.store.ts              # Active session state (resumable, timer)
│
├── types/
│   ├── database.types.ts             # Generated from Supabase schema
│   ├── domain.types.ts               # Business logic types
│   └── enums.ts                      # UserRole, QuestionType, SessionStatus
│
├── router/
│   ├── index.ts                      # Vue Router with guards
│   ├── guards/
│   │   ├── auth.guard.ts             # Redirect to /login if not authenticated
│   │   ├── profile.guard.ts          # Ensure profile exists, redirect to /setup
│   │   └── role.guard.ts             # Redirect based on role
│   └── routes/
│       ├── admin.routes.ts           # /admin/curriculum, /admin/questions
│       ├── parent.routes.ts          # /parent/students, /parent/progress/:id
│       └── student.routes.ts         # /student/subjects, /student/session/:id
│
└── utils/
    ├── validators.ts                 # Zod schemas (signup, question builder)
    ├── date-utils.ts                 # DOB validation, grade level calculation (1-6)
    ├── answer-checker.ts             # MCQ/Fill-in-blank validation logic
    └── session-utils.ts              # Score calculation, time formatting
```

### Client-side caching (Pinia)

- `useCurriculumStore`: caches grade levels, subjects, topics with `loadAll(force?)`, `refresh*` helpers, and lookup helpers (`getSubjectsByGradeLevel`, `getTopicsBySubject`) to avoid repeated Supabase reads across student/admin views.
- `useSessionStore`: caches practice sessions per student with `loadSessions(studentId, force?)`, `getSessions`, and `isLoading` helpers to reuse history data between views.
- After mutations (create/update/delete), refresh the relevant store data to keep the cache in sync.

---

## Key Technical Decisions

### 1. Signup Flow - Parent/Student Only

Admin accounts are created manually via Supabase Dashboard.

```vue
<!-- SignupForm.vue -->
<template>
  <form @submit.prevent="handleSignup">
    <Input v-model="fullName" placeholder="Full Name" />
    <Input v-model="email" type="email" placeholder="Email" />
    <Input v-model="password" type="password" placeholder="Password" />

    <!-- Date of Birth Picker -->
    <DatePicker v-model="dateOfBirth" label="Date of Birth" />

    <!-- Role Selector: ONLY Parent/Student -->
    <Select v-model="role">
      <option value="parent">Parent</option>
      <option value="student">Student</option>
    </Select>

    <Button type="submit">Sign Up</Button>
  </form>
</template>
```

```typescript
// auth.service.ts
async signUp(
  email: string,
  password: string,
  fullName: string,
  dob: Date,
  role: 'parent' | 'student'
) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        date_of_birth: dob.toISOString(),
        role: role
      }
    }
  });
  // Profile NOT created here - happens on first login
  return { data, error };
}
```

---

### 2. Profile Creation on First Login

**NOT via trigger** - created programmatically when user signs in.

```typescript
// profile.service.ts
async ensureProfileExists(userId: string): Promise<Profile | null> {
  // Check if profile exists
  const { data: existing } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (existing) return existing;

  // Get user metadata from auth
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // Create profile from auth metadata
  const { data: newProfile, error } = await supabase
    .from('profiles')
    .insert({
      id: user.id,
      full_name: user.user_metadata.full_name,
      date_of_birth: user.user_metadata.date_of_birth,
      role: user.user_metadata.role || 'student'
    })
    .select()
    .single();

  if (error) throw error;
  return newProfile;
}
```

```typescript
// auth.store.ts (Pinia)
export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    profile: null as Profile | null
  }),

  actions: {
    async initialize() {
      const { data: { session } } = await supabase.auth.getSession();

      if (session?.user) {
        this.user = session.user;

        // Ensure profile exists on every login
        const profile = await profileService.ensureProfileExists(session.user.id);
        this.profile = profile;
      }
    }
  }
});
```

---

### 3. Router Guard for Profile Creation

```typescript
// guards/profile.guard.ts
export async function profileGuard(to: RouteLocation, from: RouteLocation, next: NavigationGuardNext) {
  const authStore = useAuthStore();

  // Skip check for auth routes
  if (to.path.startsWith('/login') || to.path.startsWith('/signup')) {
    return next();
  }

  // Check if profile exists
  if (!authStore.profile && authStore.user) {
    // Try to load/create profile
    await authStore.loadProfile();
  }

  // If still no profile, redirect to setup
  if (!authStore.profile && to.path !== '/setup') {
    return next('/setup');
  }

  // Students must have grade_level before using app
  if (
    authStore.profile?.role === 'student' &&
    !authStore.profile.grade_level &&
    to.path !== '/setup'
  ) {
    return next('/setup');
  }

  next();
}
```

---

### 4. ProfileSetup Component (First Login)

```vue
<!-- ProfileSetup.vue -->
<template>
  <div class="flex items-center justify-center min-h-screen">
    <Card class="w-full max-w-md">
      <CardHeader>
        <CardTitle>Welcome! Let's set up your profile</CardTitle>
      </CardHeader>
      <CardContent>
        <form @submit.prevent="handleSubmit">
          <div v-if="role === 'student'" class="space-y-4">
            <Label>Your Current Grade/Year</Label>
            <Select v-model="gradeYear">
              <option v-for="year in gradeYears" :key="year" :value="year">
                Year {{ year }}
              </option>
            </Select>
            <p class="text-sm text-muted-foreground">
              Based on your age, we suggest: Year {{ suggestedGradeYear }}
            </p>
          </div>
          <Button type="submit" class="w-full mt-4">Complete Setup</Button>
        </form>
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth.store';
import { useProfile } from '@/composables/useProfile';
import { calculateGradeLevel } from '@/utils/date-utils';

const authStore = useAuthStore();
const { updateProfile } = useProfile();

const gradeYear = ref<number | null>(null);
const gradeYears = ref<number[]>([]);

const role = computed(() => authStore.profile?.role);

const suggestedGradeYear = computed(() => {
  if (authStore.profile?.date_of_birth) {
    return calculateGradeLevel(new Date(authStore.profile.date_of_birth));
  }
  return null;
});

onMounted(() => {
  // Generate grade years: 1-6 (Year 1 to Year 6)
  gradeYears.value = [1, 2, 3, 4, 5, 6];

  // Pre-select suggested year based on age
  gradeYear.value = suggestedGradeYear.value;
});

async function handleSubmit() {
  if (role.value === 'student' && gradeYear.value) {
    await updateProfile({ grade_level: gradeYear.value });
  }
  // Redirect to dashboard based on role
}
</script>
```

---

### 5. Question Schema - No Difficulty Column

```typescript
// types/domain.types.ts
export interface Question {
  id: string;
  topic_id: string;
  type: QuestionType; // 'multiple_choice' | 'fill_in_blank'
  question_text: string;

  // For MCQ: ["True", "False"] or ["A", "B", "C", "D"]
  // For Fill-in-blank: null or []
  options: string[];

  // For MCQ: "0" (index of correct option)
  // For Fill-in-blank: "5" (exact answer)
  correct_answer: string;

  // For Fill-in-blank: ["five", "Five", "FIVE"]
  // For MCQ: null or []
  accepted_answers: string[];

  explanation?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}
```

**True/False Questions**: Just MCQ with 2 options.

```vue
<!-- QuestionBuilder.vue -->
<template>
  <div>
    <Select v-model="questionType">
      <option value="multiple_choice">Multiple Choice</option>
      <option value="fill_in_blank">Fill in the Blank</option>
    </Select>

    <Button v-if="questionType === 'multiple_choice'" @click="useTrueFalsePreset">
      Use True/False Preset
    </Button>

    <MCQEditor v-if="questionType === 'multiple_choice'" v-model="question" />
    <FillBlankEditor v-else-if="questionType === 'fill_in_blank'" v-model="question" />
  </div>
</template>

<script setup lang="ts">
function useTrueFalsePreset() {
  question.value.options = ['True', 'False'];
  question.value.correct_answer = '0'; // Default to True
}
</script>
```

---

### 6. Fill-in-Blank Answer Validation

```typescript
// utils/answer-checker.ts
import { levenshteinDistance } from './string-utils';

export function checkMultipleChoice(
  studentAnswer: string,
  correctAnswer: string
): boolean {
  // correctAnswer is the index (e.g., "0", "1", "2")
  return studentAnswer === correctAnswer;
}

export function checkFillInBlank(
  studentAnswer: string,
  correctAnswer: string,
  acceptedAnswers: string[]
): boolean {
  const normalized = studentAnswer.trim().toLowerCase();
  const allAccepted = [correctAnswer, ...acceptedAnswers].map(a => a.trim().toLowerCase());

  return allAccepted.some(accepted => {
    // Exact match
    if (normalized === accepted) return true;

    // Fuzzy match (Levenshtein distance <= 1 for typos)
    // e.g., "fiv" matches "five"
    return levenshteinDistance(normalized, accepted) <= 1;
  });
}
```

---

### 7. Session Management - Saved & Resumable

```typescript
// composables/useSession.ts
export function useSession() {
  const sessionStore = useSessionStore();

  async function startSession(topicId: string): Promise<string> {
    const authStore = useAuthStore();

    // Create session record with student_id
    const { data: session } = await supabase
      .from('practice_sessions')
      .insert({
        student_id: authStore.user!.id,
        topic_id: topicId,
        status: 'in_progress'
      })
      .select()
      .single();

    // Fetch 10 truly random questions from topic using PostgreSQL random()
    const { data: questions } = await supabase
      .from('questions')
      .select('*')
      .eq('topic_id', topicId)
      .order('random()')  // PostgreSQL random() for true randomization
      .limit(10);

    if (!questions || questions.length === 0) {
      throw new Error('No questions found for this topic');
    }

    // Persist the 10-question set in session_questions for resumability
    const sessionQuestions = questions.map((q, index) => ({
      session_id: session.id,
      question_id: q.id,
      question_order: index + 1
    }));

    await supabase
      .from('session_questions')
      .insert(sessionQuestions);

    sessionStore.setActiveSession(session.id, questions);
    return session.id;
  }

  async function resumeSession(sessionId: string) {
    // Load session + session_questions (ordered) + existing answers
    const { data: session } = await supabase
      .from('practice_sessions')
      .select(`
        *,
        session_questions(question_id, question_order),
        session_answers(*)
      `)
      .eq('id', sessionId)
      .single();

    // Load all 10 questions in correct order
    const questionIds = session.session_questions
      .sort((a, b) => a.question_order - b.question_order)
      .map(sq => sq.question_id);

    const { data: questions } = await supabase
      .from('questions')
      .select('*')
      .in('id', questionIds);

    // Restore order based on session_questions
    const orderedQuestions = questionIds.map(id =>
      questions.find(q => q.id === id)!
    );

    sessionStore.setActiveSession(
      sessionId,
      orderedQuestions,
      session.session_answers
    );
  }

  return { startSession, resumeSession };
}
```

---

### 8. Per-Question Timer

```vue
<!-- QuestionTimer.vue -->
<template>
  <div class="text-sm text-muted-foreground">
    Time: {{ formattedTime }}
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';

const emit = defineEmits<{
  timeUpdate: [seconds: number]
}>();

const elapsedSeconds = ref(0);
let intervalId: number | null = null;

const formattedTime = computed(() => {
  const mins = Math.floor(elapsedSeconds.value / 60);
  const secs = elapsedSeconds.value % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
});

onMounted(() => {
  intervalId = window.setInterval(() => {
    elapsedSeconds.value++;
    emit('timeUpdate', elapsedSeconds.value);
  }, 1000);
});

onUnmounted(() => {
  if (intervalId) clearInterval(intervalId);
});

defineExpose({
  reset: () => { elapsedSeconds.value = 0; },
  stop: () => { if (intervalId) clearInterval(intervalId); },
  getTime: () => elapsedSeconds.value
});
</script>
```

---

### 9. Immediate Feedback

```vue
<!-- ImmediateFeedback.vue -->
<template>
  <div class="p-4 rounded-lg" :class="isCorrect ? 'bg-green-50' : 'bg-red-50'">
    <div class="flex items-center gap-2 mb-2">
      <CheckCircle v-if="isCorrect" class="text-green-600" />
      <XCircle v-else class="text-red-600" />
      <span class="font-semibold">
        {{ isCorrect ? 'Correct!' : 'Incorrect' }}
      </span>
    </div>

    <div v-if="!isCorrect && correctAnswer" class="mb-2">
      <p class="text-sm">Correct answer: <strong>{{ correctAnswer }}</strong></p>
    </div>

    <div v-if="explanation" class="text-sm text-muted-foreground">
      <p>{{ explanation }}</p>
    </div>

    <Button @click="$emit('next')" class="mt-4">
      {{ isLastQuestion ? 'View Results' : 'Next Question' }}
    </Button>
  </div>
</template>

<script setup lang="ts">
import { CheckCircle, XCircle } from 'lucide-vue-next';

interface Props {
  isCorrect: boolean;
  correctAnswer?: string;
  explanation?: string;
  isLastQuestion: boolean;
}

defineProps<Props>();
defineEmits<{ next: [] }>();
</script>
```

---

## Design Principles

### 1. Single Responsibility Principle

Each module has ONE reason to change:

- **`auth.service.ts`**: Only handles Supabase Auth API
- **`profile.service.ts`**: Only handles profile CRUD + existence check
- **`QuestionRenderer.vue`**: Only renders questions (delegates validation to service)
- **`useTimer.ts`**: Only tracks time (no session logic)

### 2. Open/Closed Principle

Open for extension, closed for modification:

- **New question type** (e.g., Drag-and-Drop):
  - Add to `QuestionType` enum
  - Create `DragDropEditor.vue`
  - Extend `QuestionRenderer` switch statement
  - **No modifications** to existing MCQ/FillBlank code

### 3. Dependency Inversion Principle

High-level modules depend on abstractions:

- **Components** → depend on **Composables** (abstractions)
- **Composables** → depend on **Services** (abstractions)
- **Services** → only layer touching Supabase SDK
- Easy to mock services for testing

### 4. Separation of Concerns

Clear layer responsibilities:

```
Components    → Pure UI, emit events, no business logic
Composables   → Business logic, orchestrate services
Services      → Data access, API calls, error handling
Stores        → Shared reactive state (auth, curriculum cache)
Utils         → Pure functions (validation, calculations)
Router Guards → Handle profile creation flow without component logic
```

### 5. Low Coupling, High Cohesion

Minimal dependencies between modules:

- `useSession` doesn't know about auth → uses `useAuth` composable
- `QuestionRenderer` doesn't validate answers → calls `useSessionAnswer`
- Each service file handles one entity type
- Profile creation logic isolated in `profile.service.ts` + `profile.guard.ts`

---

## Implementation Phases

### Phase 1: Foundation (Database + Auth + Profile Creation)

**Goal**: Set up database, authentication, and profile creation flow.

**Tasks**:
1. Create Supabase migrations:
   - All 10 tables with comprehensive RLS policies:
     - profiles (with INSERT policy for authenticated users)
     - parent_student_links (with UNIQUE(student_id) constraint)
     - invitations
     - grade_levels
     - subjects (with grade-restricted SELECT for students)
     - topics (with grade-restricted SELECT for students)
     - questions
     - practice_sessions
     - session_questions (new table for persisting question sets)
     - session_answers
   - **NO triggers** on auth.users (profile created on first login, not signup)
2. Install dependencies:
   ```bash
   npm install @supabase/supabase-js
   npm install zod vee-validate
   npm install date-fns
   ```
3. Generate TypeScript types:
   ```bash
   npx supabase gen types typescript --project-id <project-id> > src/types/database.types.ts
   ```
4. Build services:
   - `supabase.ts` - Singleton client
   - `auth.service.ts` - signUp (with DOB, parent/student only), signIn, signOut
   - `profile.service.ts` - ensureProfileExists, getProfile, updateProfile
5. Create auth store:
   - `auth.store.ts` - initialize() calls ensureProfileExists on app load
   - Reactive `user` and `profile` state
6. Build components:
   - `SignupForm.vue` - email, password, full_name, DOB picker, role (parent/student)
   - `LoginForm.vue` - email, password
   - `ProfileSetup.vue` - grade_level selection for students
7. Create router guards:
   - `auth.guard.ts` - require authentication
   - `profile.guard.ts` - ensure profile exists, redirect to /setup if not
   - `role.guard.ts` - redirect based on role (admin → /admin, parent → /parent, student → /student)
8. Add routes:
   - `/signup`, `/login` - auth routes
   - `/setup` - profile setup (not protected by role guard)
   - `/admin/*`, `/parent/*`, `/student/*` - protected routes

**Acceptance Criteria**:
- User can sign up as parent or student with DOB
- On first login, profile is created automatically
- Students without grade_level are redirected to /setup
- Role-based routing works (admin/parent/student dashboards)

---

### Phase 2: Admin - Curriculum Management

**Goal**: Admin can create grade years → subjects → topics hierarchy.

**Tasks**:
1. Install shadcn components:
   ```bash
   npx shadcn-vue@latest add button card input select dialog table label
   ```
2. Build curriculum services:
   - `curriculum.service.ts` - CRUD for grade_levels, subjects, topics
3. Create curriculum store:
   - `curriculum.store.ts` - cached curriculum tree (normalized state)
4. Build components:
   - `CurriculumTree.vue` - hierarchical collapsible tree view
   - `GradeYearManager.vue` - CRUD with display_order
   - `SubjectManager.vue` - select grade, add subjects with icons
   - `TopicManager.vue` - select subject, add topics with descriptions
5. Add admin routes:
   - `/admin/curriculum` - main curriculum management page

**Acceptance Criteria**:
- Admin can create/edit/delete grade years
- Admin can create/edit/delete subjects within grades
- Admin can create/edit/delete topics within subjects
- Curriculum tree displays hierarchy correctly
- Curriculum is cached for performance

---

### Phase 3: Admin - Question Builder

**Goal**: Admin can create MCQ and Fill-in-Blank questions.

**Tasks**:
1. Build question service:
   - `question.service.ts` - CRUD with type validation (no difficulty field)
2. Install additional shadcn components:
   ```bash
   npx shadcn-vue@latest add textarea radio-group badge
   ```
3. Create components:
   - `QuestionBuilder.vue` - topic selector, type selector, submit
   - `MCQEditor.vue` - dynamic options (min 2, max 10), correct answer, True/False preset
   - `FillBlankEditor.vue` - question text, correct answer, accepted answers array
   - `QuestionBankTable.vue` - filterable table (topic, type), edit/delete
4. Build validation:
   - `validators.ts` - Zod schemas for question creation
5. Add admin routes:
   - `/admin/questions` - question bank + builder

**Acceptance Criteria**:
- Admin can create MCQ with 2-10 options
- Admin can use True/False preset (2 options)
- Admin can create Fill-in-Blank with accepted answers
- Admin can add optional explanation
- Question bank shows all questions with filters
- Admin can edit/delete questions

---

### Phase 4: Student - Practice Sessions

**Goal**: Students can start practice sessions, answer questions with timing, get immediate feedback.

**Tasks**:
1. Build session services:
   - `session.service.ts` - startSession, getSessionQuestions, submitAnswer, completeSession
   - `validation.service.ts` - checkMultipleChoice, checkFillInBlank
2. Create composables:
   - `useSession.ts` - start, resume session logic
   - `useSessionAnswer.ts` - submit answer + time, validate
   - `useTimer.ts` - track elapsed seconds
   - `useStudentFilter.ts` - filter subjects by grade_level
3. Build components:
   - `SubjectGrid.vue` - shows subjects for student's grade_level only
   - `TopicList.vue` - shows topics under selected subject
   - `SessionView.vue` - container for 10-question flow
   - `QuestionRenderer.vue` - switches between MCQ/FillBlank
   - `MCQQuestion.vue` - radio buttons for options
   - `FillBlankQuestion.vue` - text input
   - `QuestionTimer.vue` - displays elapsed time, exposes getTime()
   - `ImmediateFeedback.vue` - correct/wrong + explanation + next button
   - `SessionSummary.vue` - final score, total time, review all Q&A
4. Add session store:
   - `session.store.ts` - active session state, current question index, timer state
5. Add student routes:
   - `/student/subjects` - subject grid
   - `/student/topics/:subjectId` - topic list
   - `/student/session/:sessionId` - active session view
   - `/student/history` - past sessions

**Acceptance Criteria**:
- Student sees only subjects for their grade_level (enforced by RLS, not just UI)
- Student can start a session (10 truly random questions via PostgreSQL random())
- Question set is persisted in session_questions table for resumability
- Timer tracks time per question
- Student gets immediate feedback after answering
- Student can resume in-progress sessions (loads from session_questions)
- Session summary shows score, time, and review

---

### Phase 5: Parent - Student Linking

**Goal**: Parents can invite students, students can accept invitations.

**Tasks**:
1. Build invitation service:
   - `invitation.service.ts` - sendInvitation, getInvitations, acceptInvitation, rejectInvitation
2. Create composable:
   - `useInvitations.ts` - orchestrate invitation logic
3. Build components:
   - `InviteStudentDialog.vue` - email input, send button
   - `PendingInvitations.vue` - list sent/received invitations, accept/reject
4. Add routes:
   - `/parent/invitations` - manage invitations
   - `/student/invitations` - view received invitations

**Acceptance Criteria**:
- Parent can send invitation via email
- Student receives invitation (shown in /student/invitations)
- Student can accept/reject invitation
- Accepting creates parent_student_link (validates 1 parent per student)
- Both parties can see link status

---

### Phase 6: Parent - Progress Dashboard

**Goal**: Parents can view linked students' progress and session history.

**Tasks**:
1. Build student-progress service:
   - `student-progress.service.ts` - getLinkedStudents, getStudentSessions
2. Create components:
   - `StudentCardGrid.vue` - cards for each linked student (name, grade_level, avg score)
   - `StudentDetailView.vue` - individual student info + session history
   - `SessionHistoryTable.vue` - columns: date, topic, score, time, view details
3. Optional: Add charts
   - Install Recharts or shadcn Chart components
   - Progress over time (line chart)
   - Performance by topic (bar chart)
4. Add parent routes:
   - `/parent/students` - student card grid
   - `/parent/progress/:studentId` - student detail view

**Acceptance Criteria**:
- Parent sees all linked students
- Parent can view each student's session history
- Parent can filter sessions by date, topic, grade
- Parent can view detailed session answers
- Charts show progress trends (optional)

---

### Phase 7: Polish & Optimization

**Goal**: Improve UX, performance, and error handling.

**Tasks**:
1. Add loading states:
   - Skeleton components for loading data
   - Suspense wrappers for async components
2. Error handling:
   - Install toast library: `npx shadcn-vue@latest add toast`
   - Centralized error handler
   - User-friendly error messages
3. Form validation:
   - Zod schemas for all forms
   - vee-validate integration
4. Responsive design:
   - Test all components on mobile/tablet
   - Adjust Tailwind breakpoints
5. Dark mode:
   - Add theme toggle
   - Test all components in dark mode
6. Animations:
   - Vue Transition for route changes
   - Tailwind animations for feedback
7. Search/filters:
   - Add search for topic selection
   - Autocomplete for question bank
8. Pagination:
   - Server-side pagination for large datasets
   - Infinite scroll for question bank
9. Session abandonment:
   - Cron job to auto-complete sessions after 24h inactive
10. Performance:
    - Lazy load routes
    - Virtual scrolling for large lists
    - Image optimization

**Acceptance Criteria**:
- All forms validate with helpful error messages
- Loading states show for async operations
- Error handling is graceful and informative
- Responsive on mobile/tablet/desktop
- Dark mode works throughout app
- Smooth animations enhance UX
- Performance is optimized for large datasets

---

## Technology Stack

### Frontend
- **Framework**: Vue 3.5 (Composition API)
- **Language**: TypeScript 5.9
- **UI Library**: Shadcn-vue (New York style)
- **Styling**: Tailwind CSS 4
- **Icons**: Lucide Vue Next
- **State Management**: Pinia 3.0
- **Routing**: Vue Router 4
- **Form Validation**: Zod + vee-validate
- **Build Tool**: Vite 7.1

### Backend
- **BaaS**: Supabase
  - **Auth**: Supabase Auth (email/password)
  - **Database**: PostgreSQL with RLS
  - **Storage**: Supabase Storage (for avatars)
  - **Realtime**: Supabase Realtime (optional)

### Testing
- **Unit Tests**: Vitest
- **E2E Tests**: Playwright (optional)

### Development Tools
- **Package Manager**: npm
- **Linting**: ESLint 9.x
- **Formatting**: Prettier
- **Version Control**: Git

---

## Future Expansion

### Designed for Scalability

The architecture supports these future features with minimal refactoring:

1. **Additional Question Types**
   - Drag-and-Drop
   - Matching
   - Essay (with AI grading)
   - **How**: Add to `QuestionType` enum, create new editor component

2. **Timed Assessments**
   - Add `time_limit` to sessions
   - Disable resume for timed tests
   - Auto-submit on timeout
   - **How**: Extend `practice_sessions` table, add timer logic to `SessionView`

3. **Question Pools**
   - Curated sets of questions
   - Assign pools to topics
   - **How**: Add `question_pools` table with many-to-many relationship

4. **Adaptive Difficulty**
   - Track student performance
   - Adjust question selection based on history
   - **How**: Re-add `difficulty` column, use session history to select questions

5. **Leaderboards**
   - Rankings by topic, grade, or school
   - **How**: Add `leaderboards` table, aggregate session scores

6. **Achievements/Badges**
   - Unlock achievements for milestones
   - **How**: Add `achievements` + `student_achievements` tables

7. **Multi-language Support**
   - Translations for UI and questions
   - **How**: Add `locale` to profiles, `translations` table

8. **Organizations/Schools**
   - Multi-tenant architecture
   - Teachers, classes, schools
   - **How**: Add `organizations` table, extend RLS policies

9. **Teacher Role**
   - Assign homework
   - Grade students
   - **How**: Extend `UserRole` enum, add teacher-specific routes

10. **Analytics Dashboard**
    - Track engagement, performance trends
    - **How**: Add `analytics_events` table, build charts

### Architectural Benefits

- **Service Layer**: Easy to add caching (Redis) or switch to REST API
- **Composables**: Reusable across components, testable in isolation
- **Type Safety**: TypeScript + Supabase types prevent runtime errors
- **RLS**: Security at database level, can't be bypassed
- **Profile on Login**: Ensures profile exists before app usage, no orphaned auth users
- **Component Isolation**: Each component handles one responsibility, easy to extend

---

## Appendix

### Naming Conventions

- **Components**: PascalCase (e.g., `QuestionBuilder.vue`)
- **Composables**: camelCase with `use` prefix (e.g., `useSession.ts`)
- **Services**: camelCase with `.service` suffix (e.g., `auth.service.ts`)
- **Stores**: camelCase with `.store` suffix (e.g., `auth.store.ts`)
- **Types**: PascalCase for interfaces (e.g., `Profile`, `Question`)
- **Enums**: PascalCase (e.g., `QuestionType`, `UserRole`)

### Code Style

- **Indentation**: 2 spaces
- **Quotes**: Single quotes for strings
- **Semicolons**: Not required (ESLint auto-format)
- **Max Line Length**: 100 characters
- **Trailing Commas**: Yes

### Git Workflow

- **Branch Strategy**: Feature branches (e.g., `feature/question-builder`)
- **Commits**: Conventional Commits (e.g., `feat: add MCQ editor`)
- **PR Reviews**: Required before merge to `main`

### Environment Variables

Create `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

---

## Summary

This architecture document provides a comprehensive blueprint for the Peak Mark study platform. The design prioritizes:

- **Scalability**: Easy to add new features without refactoring
- **Maintainability**: Clear separation of concerns, single responsibility
- **Type Safety**: TypeScript throughout, Supabase-generated types
- **Security**: RLS policies at database level
- **UX**: Immediate feedback, resumable sessions, role-based dashboards

Follow the implementation phases sequentially for a smooth development process. Each phase builds on the previous one, with clear acceptance criteria.

**Ready to build the future of education!** 🚀
