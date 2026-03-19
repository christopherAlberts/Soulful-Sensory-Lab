import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../api/client';
import styles from './Profile.module.css';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState({ firstName: '', lastName: '' });
  const [password, setPassword] = useState({ current: '', new: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setProfile({ firstName: user.firstName, lastName: user.lastName });
    }
  }, [user]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      await api('/users/profile', {
        method: 'PATCH',
        body: JSON.stringify(profile),
      });
      await refreshUser();
      setMessage({ type: 'success', text: 'Profile updated!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (password.new !== password.confirm) {
      setMessage({ type: 'error', text: 'New passwords do not match' });
      return;
    }
    if (password.new.length < 8) {
      setMessage({ type: 'error', text: 'Password must be at least 8 characters' });
      return;
    }
    setSaving(true);
    try {
      await api('/users/password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: password.current,
          newPassword: password.new,
        }),
      });
      setPassword({ current: '', new: '', confirm: '' });
      setMessage({ type: 'success', text: 'Password changed!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className={styles.page}>
      <h1>My Profile</h1>

      <section className={styles.card}>
        <h2>Edit Profile</h2>
        <form onSubmit={saveProfile} className={styles.form}>
          <label>
            Email (read-only)
            <input type="email" value={user.email} disabled />
          </label>
          <label>
            First name
            <input
              value={profile.firstName}
              onChange={(e) => setProfile((p) => ({ ...p, firstName: e.target.value }))}
              required
            />
          </label>
          <label>
            Last name
            <input
              value={profile.lastName}
              onChange={(e) => setProfile((p) => ({ ...p, lastName: e.target.value }))}
              required
            />
          </label>
          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </section>

      <section className={styles.card}>
        <h2>Change Password</h2>
        <form onSubmit={changePassword} className={styles.form}>
          <label>
            Current password
            <input
              type="password"
              value={password.current}
              onChange={(e) => setPassword((p) => ({ ...p, current: e.target.value }))}
              required
            />
          </label>
          <label>
            New password
            <input
              type="password"
              value={password.new}
              onChange={(e) => setPassword((p) => ({ ...p, new: e.target.value }))}
              required
              minLength={8}
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              value={password.confirm}
              onChange={(e) => setPassword((p) => ({ ...p, confirm: e.target.value }))}
              required
            />
          </label>
          <button type="submit" disabled={saving}>
            {saving ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </section>

      {message && (
        <div className={message.type === 'success' ? styles.success : styles.error}>
          {message.text}
        </div>
      )}
    </div>
  );
}
