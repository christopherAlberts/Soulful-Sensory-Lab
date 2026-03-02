import { Link } from 'react-router-dom';
import './AdminDocs.css';

const SECTIONS = [
  { id: 'accessing', title: 'Accessing the Admin Dashboard' },
  { id: 'overview', title: 'Overview' },
  { id: 'users', title: 'User Management' },
  { id: 'categories', title: 'Appointment Categories' },
  { id: 'todos', title: 'Todo (Tasks & Developments)' },
  { id: 'settings', title: 'Settings' },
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
            <p>The Admin Dashboard lets you manage users, appointment categories, tasks (Todo), and settings. All edit forms open in popup modals.</p>
          </section>

          <section id="users">
            <h2>3. User Management</h2>
            <p>Create, edit, and manage staff accounts. Click <strong>Edit</strong> on a user card to open the edit popup. You can change email, telephone, admin status, and active status. Use the <strong>Delete</strong> button to remove a user (cannot delete the last admin). Deactivate users by unchecking "Active" instead of deleting.</p>
          </section>

          <section id="categories">
            <h2>4. Appointment Categories</h2>
            <p>Add, edit, or delete appointment types. Click <strong>Edit</strong> to open the edit popup. Each category has a name, color (for the calendar), optional capacity limit (e.g. WALK IN max 15), and default duration. Use the color picker to change colors. Delete is available in the edit form; it will fail if appointments use this category.</p>
          </section>

          <section id="todos">
            <h2>5. Todo (Tasks & Developments)</h2>
            <p>Manage tasks on a Kanban board with columns: Assigned, Pending, Rejected, Completed, Resolved. Click <strong>+ New Task</strong> or click a card to edit. Assign tasks to users, set priority and status, add tags and attachments. Drag cards between columns or use the status dropdown to change status.</p>
          </section>

          <section id="settings">
            <h2>6. Settings</h2>
            <p>Clinic settings, business hours, and system preferences will be configured here (coming soon).</p>
          </section>

          <section id="troubleshooting">
            <h2>7. Troubleshooting</h2>
            <p>If you cannot access the Admin Dashboard, ensure your account has <code>admin=true</code>. If you cannot delete a user, ensure you are not deleting the last admin. If you cannot delete a user or patient, they may have linked records (e.g. appointments).</p>
          </section>
        </div>
      </div>
    </div>
  );
}
