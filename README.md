# Real-Time Patient Input Form And Staff View System

A responsive, real-time patient intake system built with Next.js and Supabase. Patients fill in their personal details on form, and staff see the information appear on their dashboard live — no refresh needed.

The project has two interfaces:

- **Patient Form** (`/patient`) — a form patients use to enter their personal information.
- **Staff View** (`/staff`) — a dashboard where staff monitor patient information in real time, including whether each patient is actively filling in the form, has submitted, or is inactive.

## Features

- Real-time sync between the patient form and the staff dashboard (Supabase Realtime — no manual refresh)
- Auto-save while typing so staff see progress as the patient fills the form
- Status indicators per patient 🟡 Active, 🟢 Submitted, ⚪ Inactive
- Form validation (required fields, valid email, valid phone number), including conditional validation for the optional emergency contact section
  
### Bonus features

- Session persistence via (`/localStorage`), so a patient can close and reopen the form without losing their in-progress entry
- Search patients by name on the staff dashboard
- Edit after submit — a patient can reopen their submitted form and update their information; status returns to Active until they submit again.
- Add New Patient — start a fresh form for the next patient.
- Log Out — explicitly ends the current patient's session (status set to Inactive) and opens a fresh form for the next.

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | [Next.js](https://nextjs.org) (App Router) |
| Styling | [Tailwind CSS](https://tailwindcss.com) |
| Forms & Validation | [react-hook-form](https://react-hook-form.com) + [Zod](https://zod.dev) |
| Real-time Communication | [Supabase Realtime](https://supabase.com/docs/guides/realtime) (Postgres change data capture over WebSockets) |
| Database | [Supabase](https://supabase.com) (Postgres) |
| Hosting | Netlify |

## Project Structure

```
app/
  patient/page.tsx
  staff/page.tsx
  layout.tsx
  globals.css

components/
  patient/PatientForm.tsx
  staff/StaffDashboard.tsx    

hooks/
  usePatientSession.ts

lib/
  supabase.ts
  patient.mapper.ts

schemas/
  patient.schema.ts

types/
  patient.ts
```

## Component Architecture

- **`PatientForm`** owns the entire patient-side lifecycle: creating/resuming a session on mount, auto-saving field changes, validating and submitting, and the post-submission actions (Edit / Add New Patient / Log Out). It talks to Supabase directly via `lib/supabase.ts`.
- **`StaffDashboard`** owns the staff-side lifecycle: loading the patient list, subscribing to realtime changes, filtering by search, and rendering each patient as an expandable row with a status indicator.
- **`usePatientSession`** is a small hook that isolates all `localStorage` access for the patient's session id, so `PatientForm` doesn't touch `window.localStorage` directly.
- **`lib/patient.mapper.ts`** isolates the snake_case (DB) ↔ camelCase (app) conversion in one place, so the rest of the app only ever works with the camelCase `Patient` type.

## Real-Time Synchronization Flow

1. When a patient opens `/patient`, a new row is inserted into the `patients` table (or an existing row is resumed via the `localStorage` session id), with `status = 'active'`.
2. As the patient types, form values are auto-saved (debounced) with `supabase.from("patients").update(...)`.
3. `StaffDashboard` subscribes to the `patients` table via `supabase.channel(...).on("postgres_changes", ...)`. Every insert/update on `patients` triggers a re-fetch of the patient list, so staff see new patients and field updates appear live.
4. On submit, the row's `status` is set to `'submitted'` — the staff dashboard's indicator turns green.
5. If a patient closes the tab without submitting, a cleanup effect sets `status` back to `'inactive'`; the "Log Out" action does this explicitly and immediately.

This all happens over Supabase Realtime, which is a managed WebSocket layer on top of Postgres logical replication.

## Setup Instructions

### Step 1 Prerequisites

Node.js 18.18+

### Step 2 Clone Repository

```bash
git clone https://github.com/KotchapornMeenarong/REALTIME-PATIENT-INPUT-FORM.git
```

### Step 3 Install dependencies

```bash
npm install
```

### Step 4 Set up the database

In the Supabase Dashboard, open **SQL Editor** and run the schema below. It creates the `patients` table, keeps `updated_at` fresh on every edit, opens up the Row Level Security policies the app needs (there is no login — both the patient form and the staff dashboard use the same publishable key), and enables Realtime on the table.

```sql

create table if not exists patients (
  id uuid primary key default gen_random_uuid(),

  status text not null default 'inactive'
    check (status in ('active', 'inactive', 'submitted')),

  first_name text not null default '',
  middle_name text not null default '',
  last_name text not null default '',
  date_of_birth date,

  gender text
    check (gender in ('male', 'female')),

  phone_number text not null default '',
  email text not null default '',
  address text not null default '',

  preferred_language text not null default '',
  nationality text not null default '',
  religion text not null default '',

  emergency_contact_name text not null default '',
  emergency_contact_relationship text not null default '',
  emergency_contact_phone text not null default '',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);


create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_patients_updated_at on patients;

create trigger trg_patients_updated_at
before update on patients
for each row
execute function set_updated_at();

alter table patients enable row level security;

drop policy if exists "anon can insert patients" on patients;
create policy "anon can insert patients"
on patients
for insert
to anon
with check (true);

drop policy if exists "anon can select patients" on patients;
create policy "anon can select patients"
on patients
for select
to anon
using (true);

drop policy if exists "anon can update patients" on patients;
create policy "anon can update patients"
on patients
for update
to anon
using (true)
with check (true);
```

### Step 5 Configure environment variables

Copy the values from **Project Settings → API** in the Supabase Dashboard into a `.env.local` file at the project root:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxxxxxx
```

### Step 6 Run the dev server

```bash
npm run dev
```

- Patient Form: [http://localhost:3000/patient](http://localhost:3000/patient)
- Staff Dashboard: [http://localhost:3000/staff](http://localhost:3000/staff)

Open both in separate tabs/devices to see the real-time sync in action.

## Deployment

Deployed on Netlify
- **Patient Form** — **https://marvelous-kataifi-c19b89.netlify.app/patient**
- **Staff View** — **https://marvelous-kataifi-c19b89.netlify.app/patient**
