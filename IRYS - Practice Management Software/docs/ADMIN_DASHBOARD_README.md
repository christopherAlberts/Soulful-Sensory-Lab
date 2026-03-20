# IRYS Admin Dashboard — User Guide

This guide explains how to use the IRYS Admin Dashboard. The Admin Dashboard is available only to users with administrator privileges (`admin=true`).

---

## Table of Contents

1. [Accessing the Admin Dashboard](#1-accessing-the-admin-dashboard)
2. [Overview](#2-overview)
3. [Settings](#3-settings)
4. [User Management](#4-user-management)
5. [Appointment Categories](#5-appointment-categories)
6. [Data Upload](#6-data-upload)
7. [Stock & Inventory Configuration](#7-stock--inventory-configuration)
8. [System Settings](#8-system-settings)
9. [Audit Log](#9-audit-log)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Accessing the Admin Dashboard

### Requirements

- You must be logged in with an account that has `admin=true`
- If you do not have admin access, contact an existing administrator

### Navigation

1. Log in to IRYS
2. Click your **username** or **profile icon** in the top-right corner
3. Select **Admin Dashboard** from the dropdown menu
4. Alternatively, use the direct URL: `/admin` (if your base URL is `http://localhost:3070`, then `http://localhost:3070/admin`)

### Quick Links

- [Settings](#3-settings)
- [User Management](#4-user-management)
- [Appointment Categories](#5-appointment-categories)
- [Data Upload](#6-data-upload)
- [Stock & Inventory Configuration](#7-stock--inventory-configuration)
- [System Settings](#8-system-settings)
- [Audit Log](#9-audit-log)

---

## 2. Overview

The Admin Dashboard is the central control panel for your practice. From here you can:

| Section | Purpose |
|---------|---------|
| **Settings** | Configure clinic information, business hours, and defaults |
| **User Management** | Create, edit, and manage staff accounts |
| **Appointment Categories** | Add, edit, and color-code appointment types |
| **Data Upload** | Bulk import patients, appointments, or categories |
| **Stock & Inventory** | Configure inventory items and reorder levels |
| **System Settings** | Theme, date format, language |
| **Audit Log** | View history of sensitive actions |

---

## 3. Settings

### Clinic Information

Configure your practice's basic details:

| Field | Description |
|-------|-------------|
| **Clinic Name** | Display name shown throughout the app |
| **Address** | Full address for correspondence and reports |
| **Phone** | Main contact number |
| **Email** | Main contact email |

### Business Hours

Set default opening and closing times for each day of the week:

- **Monday – Friday** — Typically 08:00–17:00 (adjust as needed)
- **Saturday** — Optional; set hours or mark as closed
- **Sunday** — Optional; set hours or mark as closed

These hours are used for:
- Default availability when creating appointments
- Calendar display boundaries
- Reporting and analytics

### Session Defaults

- **Default appointment duration** — e.g. 15, 20, or 30 minutes
- **Buffer between appointments** — Optional gap (e.g. 5 minutes) for room turnover

### Usage

1. Go to **Admin Dashboard → Settings**
2. Edit the fields as needed
3. Click **Save** to apply changes

---

## 4. User Management

### Viewing Users

1. Go to **Admin Dashboard → User Management**
2. A table lists all users with: Username, Email, Telephone, Admin status, Active status
3. Use search or filters to find specific users

### Creating a New User

1. Click **Add User**
2. Fill in:
   - **Username** — Unique (required)
   - **Password** — Minimum length enforced (required)
   - **Email** — Valid email (required)
   - **Telephone** — Contact number (required)
   - **Admin** — Check to grant admin privileges (default: unchecked)
3. Click **Create User**

### Editing a User

1. Find the user in the list
2. Click **Edit**

You can change:
- Email
- Telephone
- Admin status
- Active status (deactivate without deleting)

### Resetting a Password

1. Find the user
2. Click **Reset Password**
3. Enter the new password (or generate a temporary one)
4. The user will need to change it on first login (optional, configurable)

### Deactivating a User

- Set **Active** to **No** — the user can no longer log in
- Their data and history remain for audit purposes

---

## 5. Appointment Categories

### Purpose

Appointment categories define the types of appointments shown on the calendar. Each category has:
- **Name** — e.g. "FOLLOW-UPS", "WALK IN"
- **Color** — Used for calendar display
- **Capacity limit** — Optional (e.g. WALK IN max 15, VISUAL FIELD max 3)
- **Description** — Optional

### Viewing Categories

1. Go to **Admin Dashboard → Appointment Categories**
2. A list shows all categories with name, color, and capacity

### Adding a Category

1. Click **Add Category**
2. Enter:
   - **Name** — e.g. "LASER"
   - **Color** — Use the color picker or enter hex (e.g. `#FF5733`)
   - **Capacity limit** — Leave blank for no limit, or enter a number
   - **Description** — Optional
3. Click **Save**

### Editing a Category

1. Click **Edit** next to the category
2. Change name, color, capacity, or description
3. Click **Save**

**Note:** Changing a category's color updates all existing and future appointments of that type.

### Deleting a Category

- Use **Delete** only if no appointments use this category
- If appointments exist, you must reassign them or delete them first

### Default Categories

IRYS ships with these default categories (you can edit or remove them):

| Category | Typical Capacity |
|----------|------------------|
| FOLLOW-UPS | — |
| CLINIC F/UP | — |
| THEATRE LA (NEW) | — |
| WALK IN | 15 |
| THEATRE GA | — |
| AVASTIN | — |
| LASER | — |
| DR SM + AXM CLINIC | — |
| NEW PATIENTS | — |
| DEP EVENTS | — |
| Birthdays | — |
| EYECLINIC/WARD Nursing | — |
| Tasks | — |
| VISUAL FIELD | 3 |

---

## 6. Data Upload

### Bulk Patient Import

1. Go to **Admin Dashboard → Data Upload**

2. Prepare a CSV or Excel file with columns:
   - First Name, Last Name, Date of Birth, ID Number
   - Phone, Email, Address
   - Insurance (optional), Notes (optional)

3. Click **Upload Patients**
4. Select your file
5. Map columns to fields (if auto mapping fails)
6. Review preview and click **Import**

### Bulk Appointment Import

1. Go to **Admin Dashboard → Data Upload**

2. Prepare a CSV with columns:
   - Patient ID or Name, Date, Time, Category, Duration (minutes)
   - Notes (optional)

3. Click **Upload Appointments**
4. Select file and map columns
5. Review and import

### Category Presets

- **Export** — Download current categories as JSON/CSV
- **Import** — Upload a preset file to restore or add categories

---

## 7. Stock & Inventory Configuration

### Adding Inventory Items

1. Go to **Admin Dashboard → Stock & Inventory**

2. Click **Add Item**

3. Enter:
   - **Name** — e.g. "Avastin 5mg"
   - **SKU** — Stock keeping unit (optional)
   - **Category** — e.g. "Injectables", "Consumables"
   - **Unit** — e.g. "vial", "box", "pack"
   - **Reorder level** — Alert when stock falls below this

4. Click **Save**

### Editing Items

- Click **Edit** next to an item
- Update any field

### Reorder Levels

- Set **Reorder level** when stock falls below this number, the system will alert
- Alerts appear in the dashboard and notifications

---

## 8. System Settings

### Theme

- **Default theme** — Light, Dark, or System (follow user's device)
- **Light/Dark mode toggle** — Users can override in the main app

### Date & Time Format

- **Date format** — e.g. DD/MM/YYYY or MM/DD/YYYY
- **Time format** — 12-hour or 24-hour

### Language

- Reserved for future multi-language support

---

## 9. Audit Log

### Purpose

The Audit Log records sensitive actions for compliance and troubleshooting.

### What Is Logged

- User creation, editing, deactivation
- Settings changes
- Bulk data imports
- Category changes
- Admin actions

### Viewing the Log

1. Go to **Admin Dashboard → Audit Log**
2. Filter by:
   - Date range
   - User
   - Action type
3. Export to CSV if needed

---

## 10. Troubleshooting

### I cannot access the Admin Dashboard

- Ensure your account has `admin=true`
- If you are the first user, you may need to set admin via database or seed script

### Changes do not appear

- Refresh the page
- Check that you clicked **Save**
- Confirm no validation errors in the form

### Bulk import fails

- Verify CSV/Excel format matches expected columns
- Check for special characters or encoding issues (use UTF-8)
- Ensure date format matches system settings

### Category color not updating

- Hard refresh (Ctrl+F5 or Cmd+Shift+R)
- Clear browser cache

---

**For more information, see the main [README](../README.md).**
