# IRIS Admin Dashboard — User Guide

This guide explains how to use the IRIS Admin Dashboard. The Admin Dashboard is available only to users with administrator privileges (`admin=true`).

---

## Table of Contents

1. [Accessing the Admin Dashboard](#1-accessing-the-admin-dashboard)
2. [Overview](#2-overview)
3. [User Management](#3-user-management)
4. [Appointment Categories](#4-appointment-categories)
5. [Todo (Tasks & Developments)](#5-todo-tasks--developments)
6. [Settings](#6-settings)
7. [Troubleshooting](#7-troubleshooting)

---

## 1. Accessing the Admin Dashboard

### Requirements

- You must be logged in with an account that has `admin=true`
- If you do not have admin access, contact an existing administrator

### Navigation

1. Log in to IRIS
2. Click your **username** or **profile icon** in the top-right corner
3. Select **Admin Dashboard** from the dropdown menu
4. Alternatively, use the direct URL: `/admin` (if your base URL is `http://localhost:3070`, then `http://localhost:3070/admin`)

### Quick Links

- [User Management](#3-user-management)
- [Appointment Categories](#4-appointment-categories)
- [Todo](#5-todo-tasks--developments)
- [Settings](#6-settings)

---

## 2. Overview

The Admin Dashboard is the central control panel for your practice. From here you can:

| Section | Purpose |
|---------|---------|
| **User Management** | Create, edit, delete, and manage staff accounts |
| **Appointment Categories** | Add, edit, delete, and color-code appointment types |
| **Todo** | Manage tasks and developments on a Kanban board |
| **Settings** | Configure clinic information and business hours (coming soon) |

All edit forms open in popup modals.

---

## 3. User Management

### Viewing Users

1. Go to **Admin Dashboard → Users**
2. User cards show: Username, Email, Telephone, Admin status, Active status

### Creating a New User

New users are created via the **Register** page. Admin users can set the Admin flag when creating accounts.

### Editing a User

1. Find the user in the list
2. Click **Edit** — a popup modal opens
3. Change Email, Telephone, Admin status, or Active status
4. Click **Save**

### Deleting a User

1. Open the edit popup
2. Click **Delete** (red button, left side)
3. Confirm — the user is permanently removed

**Note:** You cannot delete the last admin user. Deactivate instead by unchecking "Active" if you need to disable an admin.

### Deactivating a User

- Uncheck **Active** in the edit form — the user can no longer log in
- Their data and history remain

---

## 4. Appointment Categories

### Purpose

Appointment categories define the types of appointments shown on the calendar. Each category has:
- **Name** — e.g. "FOLLOW-UPS", "WALK IN"
- **Color** — Used for calendar display
- **Capacity limit** — Optional (e.g. WALK IN max 15, VISUAL FIELD max 3)
- **Default duration** — Optional (minutes)
- **Description** — Optional

### Viewing Categories

1. Go to **Admin Dashboard → Categories**
2. A list shows all categories with name, color, capacity, and duration

### Adding a Category

1. Click **+ Add Category**
2. Enter name, color, capacity limit (optional), default duration (optional), description (optional)
3. Click **Add**

### Editing a Category

1. Click **Edit** next to the category — a popup modal opens
2. Change name, color, capacity, default duration, or description
3. Click **Save**

You can also change the color directly from the category list using the color picker.

### Deleting a Category

1. Open the edit popup
2. Click **Delete** (red button)
3. Confirm — deletion will fail if any appointments use this category

### Default Categories

IRIS ships with default categories (e.g. FOLLOW-UPS, WALK IN, LASER). You can edit or remove them.

---

## 5. Todo (Tasks & Developments)

### Purpose

Manage internal tasks and developments on a Kanban board.

### Columns

- **Assigned** — Tasks assigned to a user
- **Pending** — Awaiting action
- **Rejected** — Declined or not proceeding
- **Completed** — Done
- **Resolved** — Closed/resolved (full-width row at bottom)

### Creating a Task

1. Click **+ New Task**
2. Fill in: Name, Description, Assign to, Status, Priority, Tags, Attachments
3. Click **Create**

### Editing a Task

1. Click a task card — a popup modal opens
2. Change any field
3. Click **Save**

### Changing Status

- Use the status dropdown on the card, or
- Drag the card to another column

### Deleting a Task

1. Open the edit popup
2. Click **Delete**
3. Confirm

---

## 6. Settings

Clinic information, business hours, and system preferences will be configured here (coming soon).

---

## 7. Troubleshooting

### I cannot access the Admin Dashboard

- Ensure your account has `admin=true`
- If you are the first user, you may need to set admin via database or seed script

### I cannot delete a user

- You cannot delete the last admin user — deactivate instead
- The user may have linked records (e.g. todos assigned to them)

### I cannot delete a patient or category

- Patients with linked appointments cannot be deleted
- Categories with linked appointments cannot be deleted

### Changes do not appear

- Refresh the page
- Check that you clicked **Save**
- Confirm no validation errors in the form

### Category color not updating

- Hard refresh (Ctrl+F5 or Cmd+Shift+R)
- Clear browser cache

---

**For more information, see the main [README](../README.md).**
