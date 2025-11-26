# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Peak-mark is a Vue 3 + TypeScript educational platform with role-based access for administrators, parents, and students. It provides practice sessions, progress tracking, and parent-student linkage features backed by Supabase.

## Development Commands

### Daily Development
```bash
npm run dev                    # Start development server with hot reload
npm run type-check             # Run TypeScript type checking
npm run lint                   # Lint and auto-fix code
npm run format                 # Format code with Prettier
npm run build                  # Type-check and build for production
npm run preview                # Preview production build locally
```

### Testing
```bash
npm run test:unit              # Run all unit tests with Vitest
vitest run <file>              # Run specific test file
vitest watch                   # Run tests in watch mode
```

### Supabase
```bash
npx supabase start             # Start local Supabase instance
npx supabase stop              # Stop local Supabase instance
npx supabase db reset          # Reset database and run all migrations
npx supabase gen types typescript --local > src/types/database.types.ts  # Regenerate database types
npx supabase migration new <name>  # Create new migration file
```

### UI Components
```bash
npx shadcn-vue@latest add <component>  # Add new shadcn-vue component
```

## Architecture

### Authentication & Authorization

**Three-tier authentication system:**
1. **Auth Guard** (`src/router/guards/auth.guard.ts`) - Verifies user is logged in
2. **Profile Guard** (`src/router/guards/profile.guard.ts`) - Ensures profile exists and is complete
3. **Role Guard** (`src/router/guards/role.guard.ts`) - Enforces role-based access control

Guards are applied in order in `src/router/index.ts`. All routes require authentication except `/login`, `/signup`, and `/setup`.

**Initialization flow:**
- `src/main.ts` initializes Pinia, then calls `authStore.initialize()` before mounting
- Auth store sets up Supabase auth state listener for cross-tab sync
- Profile is fetched/created via `profileService.ensureProfileExists()`

### Role-Based Routing

Routes are organized by role with dedicated paths:
- `/admin/*` - Admin users only (curriculum management, question statistics, feedback)
- `/parent/*` - Parents only (children management, progress reports)
- `/student/*` - Students only (practice sessions, history, parent invitations)

Each role has its own view directory under `src/views/{admin,parent,student}/`.

### State Management (Pinia)

**Stores:**
- `auth.store.ts` - User authentication, profile, role-based computed properties
- `session.store.ts` - Active practice session state, question navigation, answer tracking
- `curriculum.store.ts` - Grade levels, subjects, topics cache

Stores follow pattern: state (ref), computed getters, async actions.

### Service Layer

All Supabase interactions go through services in `src/services/`:
- Each service handles one domain (auth, session, profile, questions, etc.)
- Services throw `ApiError` for consistent error handling
- Use `withRetry()` from `src/utils/retry.ts` for transient failures
- Services are imported directly (not injected)

**Key services:**
- `auth.service.ts` - Sign up, sign in, sign out, session management
- `session.service.ts` - Practice session lifecycle and answer submission
- `profile.service.ts` - Profile CRUD and avatar management
- `parent-student-links.service.ts` - Parent-student relationships
- `invitation.service.ts` - Student-initiated parent invitations

### Database Type Safety

**Type generation workflow:**
1. Database schema defined in `supabase/migrations/*.sql`
2. Run `npx supabase gen types typescript --local` to generate types
3. Types exported from `src/types/database.types.ts`
4. Domain types defined in `src/types/domain.types.ts` (extends database types)
5. Enums in `src/types/enums.ts` for type-safe constants

**Always regenerate types after schema changes.**

### Composables

Reusable logic in `src/composables/`:
- `useAuth.ts` - Access auth store conveniently
- `useSession.ts` - Access session store and related operations
- `useToast.ts` - Wrapper around vue-sonner for consistent toast notifications
- `useConfirmDialog.ts` - Confirmation dialog management
- `useInvitations.ts` - Student invitation workflow
- `useBreadcrumbs.ts` - Dynamic breadcrumb generation from route meta

Composables return reactive refs and methods. Import directly in `<script setup>`.

### UI Components

**Component organization:**
- `src/components/ui/` - shadcn-vue components (buttons, dialogs, tables, etc.)
- `src/components/{role}/` - Role-specific components (e.g., `student/UnfinishedSessionsCard.vue`)
- `src/components/` (root) - Shared components like `ConfirmDialog.vue`

Use shadcn-vue for base components. Customize in `src/components/ui/`.

### Supabase Integration

**Client configuration:**
- Singleton client in `src/lib/supabase.ts`
- Typed with `Database` from `database.types.ts`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- Auto token refresh, persistent sessions, realtime reconnection configured

**Database patterns:**
- Row-Level Security (RLS) enforced on all tables
- Profiles created via `ensureProfileExists()` on first login
- Parent-student links use both direct links and invitation system
- Practice sessions track student progress with normalized question/answer tables
- Images stored in Supabase Storage with public access policies

### Error Handling

**Consistent error handling:**
- Services throw `ApiError` (from `src/utils/api-error.ts`)
- Components catch errors and show toast notifications via `useToast()`
- Logger utility (`src/utils/logger.ts`) for development logging
- Retry logic (`src/utils/retry.ts`) for network failures

## Key Patterns

### Practice Session Flow
1. Student selects grade/subject/topic on `/student/practice`
2. `session.service.createSession()` generates session with random questions
3. Session state managed in `session.store.ts`
4. Answers submitted via `session.service.submitAnswer()`
5. Session completed via `session.service.completeSession()`
6. Review available at `/student/history/:sessionId`

### Parent-Student Linking
Two methods:
1. **Student-initiated:** Student creates invitation ’ parent accepts via code
2. **Direct link:** Admin or parent directly links (implementation varies by role)

Both create records in `parent_student_links` table.

### Route Meta & Guards
Route meta fields:
- `requiresAuth: boolean` - Requires authentication
- `requiredRole: string` - Required role (admin/parent/student)
- `breadcrumb: string` - Breadcrumb label for navigation

Guards check meta and redirect appropriately.

## Important Notes

- **Database types:** Always regenerate after migrations with `npx supabase gen types`
- **Environment:** Copy `.env.local` for local development with Supabase credentials
- **Migrations:** Never edit existing migrations; create new ones with `npx supabase migration new`
- **RLS policies:** All tables enforce RLS; test permissions for each role
- **Type safety:** Use domain types from `domain.types.ts`, not raw database types
- **Realtime:** Supabase client configured for realtime; can subscribe to table changes
- **Images:** Question images and avatars stored in Supabase Storage buckets

## Tech Stack
- Vue 3.5+ (Composition API with `<script setup>`)
- TypeScript 5.9
- Vite 7
- Pinia (state management)
- Vue Router 4 (with navigation guards)
- Supabase (auth, database, storage, realtime)
- shadcn-vue (UI components)
- Tailwind CSS 4
- VeeValidate + Zod (form validation)
- Vitest (unit testing)
