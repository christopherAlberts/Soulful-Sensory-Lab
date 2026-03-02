# IRIS — Ophthalmology Practice Management Software

A professional, user-friendly practice management system designed for ophthalmology clinics transitioning from Google Calendar. IRIS provides comprehensive scheduling, patient management, inventory control, and administrative tools in a sleek, responsive interface optimized for both desktop and mobile devices.

---

## Table of Contents

1. [Overview](#overview)
2. [Key Features](#key-features)
3. [User Authentication](#user-authentication)
4. [Patient Management](#patient-management)
5. [Calendar & Scheduling](#calendar--scheduling)
6. [Appointment Categories](#appointment-categories)
7. [Admin Dashboard](#admin-dashboard)
8. [Stock & Inventory](#stock--inventory)
9. [Additional Features](#additional-features)
10. [Technical Architecture](#technical-architecture)
11. [Getting Started](#getting-started)

---

## Overview

IRIS replaces fragmented tools (Google Calendar, spreadsheets, paper records) with a unified platform for ophthalmology practices. The system is built for high-volume clinics—supporting up to **150+ appointments per day**—with a calendar view that remains clear and usable on mobile screens.

**Design principles:**
- **Professional** — Clean, clinical aesthetic suitable for medical environments
- **User-friendly** — Intuitive workflows with minimal training
- **Responsive** — Flawless layout on desktop, tablet, and mobile
- **Accessible** — Light/dark mode toggle for user preference and reduced eye strain

---

## Key Features

| Feature | Description |
|--------|-------------|
| **User Accounts** | Role-based access for doctors, nurses, and admins |
| **Patient Onboarding** | Full patient registration and record management |
| **Multi-view Calendar** | Day, week, month, year views with color-coded appointments |
| **Drag & Drop** | Reschedule appointments by dragging; reorder within days |
| **Custom Categories** | Admin-configurable appointment types with custom colors |
| **Admin Dashboard** | Categories, users, todos, settings |
| **Todo / Tasks** | Kanban board for tasks and developments |
| **Stock Inventory** | Track medical supplies and consumables (planned) |
| **Light/Dark Mode** | System-wide theme toggle |

---

## User Authentication

### How It Works

Medical professionals (doctors, nurses, technicians) and administrators access IRIS through secure accounts. Authentication uses industry-standard practices: hashed passwords, JWT tokens for sessions, and role-based access control.

### Account Fields

| Field | Description | Required |
|-------|-------------|----------|
| **Username** | Unique login identifier | Yes |
| **Password** | Minimum length and complexity enforced | Yes |
| **Email** | Used for notifications and account recovery | Yes |
| **Telephone** | Contact number | Yes |
| **Admin** | Boolean flag; `false` by default | Yes |

### Create New Account

1. Navigate to the **Register** page
2. Enter username, password, email, and telephone
3. Admin users can set the **Admin** flag when creating accounts (or via Admin Dashboard)
4. Submit to create the account
5. Log in with the new credentials

### Login

1. Navigate to the **Login** page
2. Enter username and password
3. On success, redirect to the main dashboard/calendar view
4. Session persists until logout or token expiry

### Role-Based Access

- **Standard users** (admin=false): Access calendar, patients, appointments, and inventory
- **Admin users** (admin=true): Full access including Admin Dashboard, user management, settings, and category configuration

---

## Patient Management

### Patient Onboarding

New patients are onboarded through a structured registration flow:

1. **Demographics** — Name, date of birth, ID number, contact details
2. **Medical** — Relevant ophthalmology history, allergies, current medications
3. **Insurance** — Insurance provider and policy details (if applicable)
4. **Consent** — Consent forms and data processing agreements

### Patient Record

Each patient has a persistent record containing:

- Personal and contact information
- Appointment history
- Clinical notes (linked to appointments)
- Documents (referrals, consent forms)
- Insurance and billing information

### Patient Actions

- **Create** — "+ New Patient" opens a popup form
- **Edit** — Click "Edit" to open the patient form in a popup modal
- **Delete** — Delete button in the edit popup (cannot delete if linked to appointments)
- **View** — Click a row to open the patient profile overlay

### Search & Filter

Patients can be searched by name, ID, phone, or email. Filters support date ranges, appointment status, and custom tags.

---

## Calendar & Scheduling

### Main Calendar View

After login, users land on the **main calendar view**, the central hub for daily operations.

### View Modes

| View | Best For | Mobile Behavior |
|------|----------|-----------------|
| **Day** | High-density days (150+ appointments) | Horizontal scroll, compact time slots |
| **Week** | Planning and overview | Swipe between days, collapsible slots |
| **Month** | Long-term planning | Tap date to expand day view |
| **Year** | Annual overview | Month grid with density indicators |

### Mobile Optimization

- **Touch-friendly** — Large tap targets, swipe gestures for navigation
- **Responsive grid** — Time slots scale to screen width; horizontal scroll for dense days
- **Collapsible slots** — Multiple appointments in one slot expand on tap
- **Sticky headers** — Date and view selector remain visible while scrolling

### Appointment Actions

- **Create** — Click/tap empty slot or use "New Appointment" button
- **Edit** — Click appointment to open edit popup modal
- **Reschedule** — Drag-and-drop (desktop) or long-press to drag (mobile)
- **Cancel** — Mark as cancelled with optional reason
- **Delete** — Remove appointment from the edit popup

### Calendar Sidebar

- **Categories panel** — Filter appointments by category; top-aligned with the calendar grid
- **Timeslots / List toggle** — Switch between time-slot view and compact list view

### Color Coding

Each appointment category has an assigned color. Colors are configurable in the Admin Dashboard. Default categories and suggested colors are provided; admins can add new categories and change any color.

---

## Appointment Categories

### Default Categories

| Category | Description | Capacity Limit |
|----------|-------------|----------------|
| **FOLLOW-UPS** | Routine follow-up visits | — |
| **CLINIC F/UP** | Clinic follow-up | — |
| **THEATRE LA (NEW)** | Local anaesthesia theatre (new) | — |
| **WALK IN** | Walk-in patients | Max 15 per day |
| **THEATRE GA** | General anaesthesia theatre | — |
| **AVASTIN** | Avastin injection appointments | — |
| **LASER** | Laser procedure appointments | — |
| **DR SM + AXM CLINIC** | Specific doctor clinic | — |
| **NEW PATIENTS** | First-time patient visits | — |
| **DEP EVENTS** | Department events | — |
| **Birthdays** | Staff/patient birthdays | — |
| **EYECLINIC/WARD Nursing** | Nursing ward activities | — |
| **Tasks** | Internal tasks and reminders | — |
| **VISUAL FIELD** | Visual field testing | Max 3 per slot |

### Custom Categories

Admins can add unlimited custom categories via the Admin Dashboard:

1. Go to **Admin Dashboard → Appointment Categories**
2. Click **Add Category**
3. Enter name, optional description, capacity limit (if any), and color
4. Save — new category appears in calendar and appointment forms

---

## Admin Dashboard

The Admin Dashboard is available only to users with `admin=true`. It provides:

### Settings

- **Clinic information** — Name, address, contact details
- **Business hours** — Default opening/closing times
- **Session defaults** — Default appointment duration
- **Notification preferences** — Email/SMS reminders

### User Management

- List all users
- Create new accounts (via Register or Admin)
- Edit user details (email, telephone, admin, active) in a popup modal
- Delete users (cannot delete the last admin)
- Deactivate/activate accounts via the edit form

### Appointment Categories

- Add, edit, delete categories
- Edit opens a popup modal; delete is available in the edit form
- Set colors (hex picker), capacity limits, default duration
- Quick color change from the category list

### Todo (Tasks & Developments)

- Kanban board for tasks: Assigned, Pending, Rejected, Completed, Resolved
- Create and edit tasks in popup modals
- Assign to users, set priority and status
- Tags and attachments support

### Settings

- Clinic information, business hours, and system preferences (coming soon)

### Data Upload & System Settings

- Bulk import and system settings are planned for future releases

See **[ADMIN_DASHBOARD_README.md](./docs/ADMIN_DASHBOARD_README.md)** for detailed usage and navigation.

---

## Stock & Inventory

### Purpose

Track medical supplies, consumables, and equipment used in the clinic.

### Features

- **Items** — Name, SKU, category, unit, reorder level
- **Stock levels** — Current quantity, last updated
- **Transactions** — In/out movements with reason and user
- **Alerts** — Low-stock notifications when below reorder level
- **Reports** — Usage trends, expiry tracking (for dated items)

### Workflow

1. Admin defines inventory items and reorder levels
2. Staff record stock-in (purchases, deliveries) and stock-out (usage, wastage)
3. System alerts when items fall below threshold
4. Reports support procurement decisions

---

## Additional Features

### Light/Dark Mode Toggle

- Toggle in header/navbar
- Preference stored in user settings and localStorage
- Smooth transition between themes
- Reduces eye strain in low-light environments

### Notifications & Reminders

- Appointment reminders (email/SMS) — configurable per clinic
- Low-stock alerts for inventory
- Task reminders for staff

### Reporting

- Daily/weekly/monthly appointment summaries
- Patient volume trends
- Category utilization
- Export to CSV/PDF

### Audit Log

- Log of sensitive actions (user changes, settings, bulk imports)
- Admin-only access for compliance

### Responsive Design

- Breakpoints for mobile (<768px), tablet (768–1024px), desktop (>1024px)
- Touch-optimized controls
- Readable typography at all sizes

---

## Technical Architecture

### Stack

- **Frontend:** React (or Vue) with responsive CSS
- **Backend:** Node.js/Express (or similar)
- **Database:** PostgreSQL
- **Deployment:** Docker Compose (dev and prod)

### Branches

| Branch | Purpose |
|--------|---------|
| `main` | Production-ready code |
| `dev` | Active development |
| `production` | Production deployment (mirrors main) |

### Ports

| Environment | Frontend | Backend | Database |
|-------------|----------|---------|----------|
| Development | 3070 | 3071 | 5433 (internal) |
| Production | 3080 | 3081 | 5434 (internal) |

### Docker

- **Development:** `docker-compose.yml` — hot-reload, dev databases
- **Production:** `docker-compose.prod.yml` — optimized builds, persistent volumes

---

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Git

### Development

```bash
# Clone the repository
git clone https://github.com/christopherAlberts/Iris-Practice-Management-Software.git
cd Iris-Practice-Management-Software

# Start development environment
docker compose up -d

# Access
# Frontend: http://localhost:3070
# Backend API: http://localhost:3071
```

### Production

```bash
docker compose -f docker-compose.prod.yml up -d

# Access
# Frontend: http://localhost:3080
# Backend API: http://localhost:3081
```

### Startup Script

IRIS is integrated with the multi-project startup script:

```bash
./start_all_services.sh          # Start all services including IRIS
./start_all_services.sh --stop   # Stop all services
./start_all_services.sh --status # Check status
```

---

## Repository

- **GitHub:** https://github.com/christopherAlberts/Iris-Practice-Management-Software.git
- **Development path:** `IRYS - Practice Management Software (DEV)`
- **Production path:** `IRYS - Practice Management Software`

---

*IRIS — Streamlining ophthalmology practice management.*
