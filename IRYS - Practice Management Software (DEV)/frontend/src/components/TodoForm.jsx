import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './TodoForm.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';
const STATUSES = ['assigned', 'pending', 'rejected', 'completed', 'resolved'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const CHAT_COLORS = [
  '#e3f2fd', '#fce4ec', '#f3e5f5', '#e8f5e9', '#fff3e0',
  '#e0f7fa', '#f1f8e9', '#fde2e4', '#e8eaf6', '#e0f2f1',
];
const CHAT_COLORS_DARK = [
  '#1e3a5f', '#5c2a3d', '#4a2c5a', '#2d4a2d', '#5c4a2a',
  '#1e4a52', '#3d4a2d', '#5c2d35', '#2d3155', '#1e4a47',
];

function getChatColor(userId, isDark) {
  if (!userId) return isDark ? '#2d2d2d' : 'white';
  const palette = isDark ? CHAT_COLORS_DARK : CHAT_COLORS;
  return palette[Math.abs(userId) % palette.length];
}

export default function TodoForm({ todo, adminUsers, currentUserId, onSave, onClose, onDelete }) {
  const isEdit = !!todo;
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editText, setEditText] = useState('');
  const chatEndRef = useRef(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    assigned_to_user_id: '',
    status: 'pending',
    priority: 'medium',
  });

  useEffect(() => {
    if (todo) {
      setForm({
        name: todo.name || '',
        description: todo.description || '',
        assigned_to_user_id: todo.assigned_to_user_id || '',
        status: todo.status || 'pending',
        priority: todo.priority || 'medium',
      });
    } else {
      setForm({
        name: '',
        description: '',
        assigned_to_user_id: '',
        status: 'pending',
        priority: 'medium',
      });
    }
  }, [todo?.id]);

  useEffect(() => {
    if (todo?.id) {
      axios.get(`${API_URL}/todos/${todo.id}/messages`)
        .then((res) => setMessages(res.data))
        .catch(() => setMessages([]));
    } else {
      setMessages([]);
    }
  }, [todo?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!newMessage.trim() || !todo?.id || sendingMessage) return;
    setSendingMessage(true);
    try {
      const { data } = await axios.post(`${API_URL}/todos/${todo.id}/messages`, { message: newMessage.trim() });
      setMessages((prev) => [...prev, data]);
      setNewMessage('');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleEditMessage = (m) => {
    setEditingMsgId(m.id);
    setEditText(m.message);
  };

  const handleSaveEdit = async () => {
    if (!editingMsgId || !editText.trim() || !todo?.id) return;
    try {
      const { data } = await axios.patch(`${API_URL}/todos/${todo.id}/messages/${editingMsgId}`, { message: editText.trim() });
      setMessages((prev) => prev.map((msg) => (msg.id === data.id ? data : msg)));
      setEditingMsgId(null);
      setEditText('');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update message');
    }
  };

  const handleCancelEdit = () => {
    setEditingMsgId(null);
    setEditText('');
  };

  const handleDeleteMessage = async (m) => {
    if (!confirm('Delete this message?')) return;
    try {
      await axios.delete(`${API_URL}/todos/${todo.id}/messages/${m.id}`);
      setMessages((prev) => prev.filter((msg) => msg.id !== m.id));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete message');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      assigned_to_user_id: form.assigned_to_user_id || null,
    });
  };

  return (
    <div className="todo-form-overlay" onClick={onClose}>
      <div className="todo-form-modal" onClick={(e) => e.stopPropagation()}>
        <div className="todo-form-header">
          <h3>{isEdit ? `Edit #${todo.todo_number}` : 'New Task / Development'}</h3>
          <button type="button" className="todo-form-close" onClick={onClose}>×</button>
        </div>
        <div className="todo-form-body">
        <form onSubmit={handleSubmit} className="todo-form-fields">
          <div className="todo-form-row">
            <label>Name</label>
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
                <option key={u.id} value={u.id}>{u.first_name || u.email}</option>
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

          <div className="todo-form-actions">
            {isEdit && onDelete && (
              <button type="button" className="todo-form-delete" onClick={() => onDelete()}>
                Delete
              </button>
            )}
            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit">Save</button>
          </div>
        </form>

        {isEdit && (
          <div className="todo-form-chat">
            <label className="todo-form-chat-title">Chat</label>
            <p className="todo-form-chat-hint">Discuss this task with your team</p>
            <div className="todo-form-chat-messages">
              {messages.length === 0 ? (
                <div className="todo-form-chat-empty">No messages yet. Start the conversation.</div>
              ) : (
                messages.map((m) => {
                  const isMe = m.user_id === currentUserId;
                  const isEditing = editingMsgId === m.id;
                  const isDark = typeof document !== 'undefined' && document.documentElement?.getAttribute('data-theme') === 'dark';
                  const bubbleColor = isMe ? null : getChatColor(m.user_id, isDark);
                  return (
                    <div key={m.id} className={`todo-form-chat-bubble ${isMe ? 'todo-form-chat-bubble-me' : 'todo-form-chat-bubble-them'} ${isEditing ? 'todo-form-chat-bubble-editing' : ''}`}>
                      {!isMe && (
                        <span className="todo-form-chat-author">
                          <span className="todo-form-chat-author-dot" style={{ background: bubbleColor }} />
                          {m.author_name}
                        </span>
                      )}
                      <div
                        className="todo-form-chat-bubble-inner"
                        style={bubbleColor ? { background: bubbleColor } : undefined}
                      >
                        {isEditing ? (
                          <div className="todo-form-chat-edit-wrap">
                            <textarea
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSaveEdit(); }
                                if (e.key === 'Escape') handleCancelEdit();
                              }}
                              autoFocus
                              rows={4}
                              maxLength={2000}
                              className="todo-form-chat-edit-input"
                              placeholder="Edit message..."
                            />
                            <div className="todo-form-chat-edit-actions">
                              <button type="button" onClick={handleCancelEdit}>Cancel</button>
                              <button type="button" onClick={handleSaveEdit} disabled={!editText.trim()}>Save</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="todo-form-chat-text">{m.message}</p>
                            <div className={`todo-form-chat-bubble-footer ${isMe ? 'todo-form-chat-bubble-footer-me' : 'todo-form-chat-bubble-footer-them'}`}>
                              <span className="todo-form-chat-time">
                                {new Date(m.created_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              {isMe && (
                                <span className="todo-form-chat-actions">
                                  <button type="button" className="todo-form-chat-action-btn" onClick={() => handleEditMessage(m)} title="Edit">Edit</button>
                                  <button type="button" className="todo-form-chat-action-btn todo-form-chat-action-delete" onClick={() => handleDeleteMessage(m)} title="Delete">Delete</button>
                                </span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="todo-form-chat-input-wrap">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSendMessage(e); } }}
                placeholder="Type a message..."
                disabled={sendingMessage}
                maxLength={2000}
              />
              <button type="button" onClick={handleSendMessage} disabled={sendingMessage || !newMessage.trim()} title="Send">
                Send
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
