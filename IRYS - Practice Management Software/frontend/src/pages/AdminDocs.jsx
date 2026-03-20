import { Link } from 'react-router-dom';
import './AdminDocs.css';

const SECTIONS = [
  { id: 'accessing', title: 'Accessing the Admin Dashboard' },
  { id: 'overview', title: 'Overview' },
  { id: 'settings', title: 'Settings' },
  { id: 'users', title: 'User Management' },
  { id: 'categories', title: 'Appointment Categories' },
  { id: 'data-upload', title: 'Data Upload' },
  { id: 'inventory', title: 'Stock & Inventory Configuration' },
  { id: 'system', title: 'System Settings' },
  { id: 'audit', title: 'Audit Log' },
  { id: 'troubleshooting', title: 'Troubleshooting' },
];

export default function AdminDocs() {
  return (
    <div className="admin-docs">
      <div className="admin-docs-header">
        <Link to="/admin">← Back to Dashboard</Link>
        <h1>Admin Dashboard — User Guide</h1>
      </div>

      <div className="admin-docs-layout">
        <nav className="admin-docs-toc">
          <h3>Table of Contents</h3>
          <ul>
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="admin-docs-content">
          <section id="accessing">
            <h2>1. Accessing the Admin Dashboard</h2>
            <p>You must be logged in with an account that has <code>admin=true</code>. Click your username in the top-right and select <strong>Admin Dashboard</strong>, or go to <code>/admin</code>.</p>
          </section>

          <section id="overview">
            <h2>2. Overview</h2>
            <p>The Admin Dashboard lets you manage settings, users, appointment categories, data imports, inventory, and system preferences.</p>
          </section>

          <section id="settings">
            <h2>3. Settings</h2>
            <p>Configure clinic information, business hours, and default appointment duration. Go to <strong>Admin Dashboard → Settings</strong>.</p>
          </section>

          <section id="users">
            <h2>4. User Management</h2>
            <p>Create, edit, and manage staff accounts. You can set admin status, reset passwords, and deactivate users.</p>
          </section>

          <section id="categories">
            <h2>5. Appointment Categories</h2>
            <p>Add, edit, or delete appointment types. Each category has a name, color (for the calendar), and optional capacity limit (e.g. WALK IN max 15). Use the color picker to change colors.</p>
          </section>

          <section id="data-upload">
            <h2>6. Data Upload</h2>
            <p>Bulk import patients and appointments from CSV or Excel. Map columns to fields and review before importing.</p>
          </section>

          <section id="inventory">
            <h2>7. Stock & Inventory Configuration</h2>
            <p>Add inventory items, set reorder levels, and track stock. Low-stock alerts appear when items fall below the threshold.</p>
          </section>

          <section id="system">
            <h2>8. System Settings</h2>
            <p>Set default theme (light/dark), date and time format, and language preferences.</p>
          </section>

          <section id="audit">
            <h2>9. Audit Log</h2>
            <p>View a log of sensitive actions: user changes, settings updates, bulk imports. Filter by date, user, or action type.</p>
          </section>

          <section id="troubleshooting">
            <h2>10. Troubleshooting</h2>
            <p>If you cannot access the Admin Dashboard, ensure your account has <code>admin=true</code>. For bulk import failures, check CSV format and encoding (use UTF-8).</p>
          </section>
        </div>
      </div>
    </div>
  );
}
