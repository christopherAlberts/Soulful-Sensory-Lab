import { useState, useEffect } from 'react';
import './TodoForm.css';

const STATUSES = ['assigned', 'pending', 'rejected', 'completed', 'resolved'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export default function TodoForm({ todo, adminUsers, onSave, onClose, onDelete }) {
  const isEdit = !!todo;
  const [form, setForm] = useState({
    name: '',
    description: '',
    assigned_to_user_id: '',
    status: 'assigned',
    priority: 'medium',
    tags: '',
    attachments: '',
  });

  useEffect(() => {
    if (todo) {
      let tags = [];
      try {
        tags = Array.isArray(todo.tags) ? todo.tags : (todo.tags ? JSON.parse(todo.tags) : []);
      } catch { tags = []; }
      let attachments = [];
      try {
        attachments = Array.isArray(todo.attachments) ? todo.attachments : (todo.attachments ? JSON.parse(todo.attachments) : []);
      } catch { attachments = []; }
      setForm({
        name: todo.name || '',
        description: todo.description || '',
        assigned_to_user_id: todo.assigned_to_user_id || '',
        status: todo.status || 'pending',
        priority: todo.priority || 'medium',
        tags: Array.isArray(tags) ? tags.join(', ') : '',
        attachments: Array.isArray(attachments) ? attachments.join('\n') : '',
      });
    }
  }, [todo?.id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const tags = form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
    const attachments = form.attachments ? form.attachments.split('\n').map((a) => a.trim()).filter(Boolean) : [];
    onSave({
      ...form,
      assigned_to_user_id: form.assigned_to_user_id ? parseInt(form.assigned_to_user_id) : null,
      tags,
      attachments,
    });
  };

  return (
    <div className="todo-form-overlay" onClick={onClose}>
      <div className="todo-form-modal" onClick={(e) => e.stopPropagation()}>
        <div className="todo-form-header">
          <h3>{isEdit ? `Edit #${todo.todo_number}` : 'New Task / Development'}</h3>
          <button type="button" className="todo-form-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="todo-form-row">
            <label>Name *</label>
            <input name="name" value={form.name} onChange={handleChange} placeholder="Task name" required />
          </div>
          <div className="todo-form-row">
            <label>Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} placeholder="Description" rows={3} />
          </div>
          <div className="todo-form-row">
            <label>Assign to</label>
            <select name="assigned_to_user_id" value={form.assigned_to_user_id} onChange={handleChange}>
              <option value="">— Select user —</option>
              {adminUsers.map((u) => (
                <option key={u.id} value={u.id}>{u.username}</option>
              ))}
            </select>
          </div>
          <div className="todo-form-row">
            <label>Status</label>
            <select name="status" value={form.status} onChange={handleChange}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
          </div>
          <div className="todo-form-row">
            <label>Priority</label>
            <select name="priority" value={form.priority} onChange={handleChange}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
              ))}
            </select>
          </div>
          <div className="todo-form-row">
            <label>Tags</label>
            <input name="tags" value={form.tags} onChange={handleChange} placeholder="Comma-separated tags (e.g. bug, feature)" />
          </div>
          <div className="todo-form-row">
            <label>Attachments</label>
            <textarea name="attachments" value={form.attachments} onChange={handleChange} placeholder="URLs or file references, one per line" rows={2} />
          </div>
          <div className="todo-form-actions">
            {isEdit && onDelete && (
              <button type="button" className="todo-form-delete" onClick={() => onDelete()}>
                Delete
              </button>
            )}
            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit">{isEdit ? 'Save' : 'Create'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
