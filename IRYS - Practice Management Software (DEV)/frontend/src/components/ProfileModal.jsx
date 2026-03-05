import { useState, useEffect } from 'react';
import axios from 'axios';
import ProfileImage from './ProfileImage';
import './ProfileModal.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export default function ProfileModal({ user, onClose, onSaved, initialTab = 'profile' }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [profileForm, setProfileForm] = useState({ title: '', first_name: '', last_name: '', email: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setProfileForm({
        title: user.title || '',
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
      });
    }
  }, [user?.id, user?.title, user?.first_name, user?.last_name, user?.email]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await axios.patch(`${API_URL}/users/me`, profileForm);
      onSaved?.();
      setActiveTab('profile');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('New passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }
    setSaving(true);
    try {
      await axios.patch(`${API_URL}/users/me/password`, {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setError('');
      setActiveTab('profile');
      onSaved?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const handleProfileImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const fd = new FormData();
    fd.append('profile_image', file);
    try {
      const { data } = await axios.post(`${API_URL}/users/${user.id}/profile-image`, fd);
      onSaved?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    }
    e.target.value = '';
  };

  if (!user) return null;

  return (
    <div className="profile-modal-overlay" onClick={onClose}>
      <div className="profile-modal" onClick={(e) => e.stopPropagation()}>
        <div className="profile-modal-header">
          <h2>My Profile</h2>
          <button type="button" className="profile-modal-close" onClick={onClose}>×</button>
        </div>
        <div className="profile-modal-tabs">
          <button
            type="button"
            className={activeTab === 'profile' ? 'active' : ''}
            onClick={() => { setActiveTab('profile'); setError(''); }}
          >
            Edit Profile
          </button>
          <button
            type="button"
            className={activeTab === 'password' ? 'active' : ''}
            onClick={() => { setActiveTab('password'); setError(''); setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' }); }}
          >
            Change Password
          </button>
        </div>
        <div className="profile-modal-body">
          {error && <div className="profile-modal-error">{error}</div>}

          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile}>
              <div className="profile-modal-section">
                <ProfileImage user={user} size="lg" />
                <div className="profile-modal-upload">
                  <label className="profile-modal-upload-btn">
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp"
                      onChange={handleProfileImageUpload}
                    />
                    Change photo
                  </label>
                </div>
              </div>
              <div className="profile-modal-field">
                <label>Title</label>
                <select value={profileForm.title} onChange={(e) => setProfileForm((f) => ({ ...f, title: e.target.value }))}>
                  <option value="">—</option>
                  <option value="Mr">Mr</option>
                  <option value="Mrs">Mrs</option>
                  <option value="Ms">Ms</option>
                  <option value="Dr">Dr</option>
                  <option value="Prof">Prof</option>
                </select>
              </div>
              <div className="profile-modal-field">
                <label>First name</label>
                <input value={profileForm.first_name} onChange={(e) => setProfileForm((f) => ({ ...f, first_name: e.target.value }))} placeholder="First name" />
              </div>
              <div className="profile-modal-field">
                <label>Surname</label>
                <input value={profileForm.last_name} onChange={(e) => setProfileForm((f) => ({ ...f, last_name: e.target.value }))} placeholder="Surname" />
              </div>
              <div className="profile-modal-field">
                <label>Email</label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="Email address"
                  required
                />
              </div>
              <div className="profile-modal-actions">
                <button type="button" onClick={onClose}>Cancel</button>
                <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          )}

          {activeTab === 'password' && (
            <form onSubmit={handleChangePassword}>
              <div className="profile-modal-field">
                <label>Current password</label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }))}
                  placeholder="Enter current password"
                  required
                />
              </div>
              <div className="profile-modal-field">
                <label>New password</label>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))}
                  placeholder="Min 6 characters"
                  required
                  minLength={6}
                />
              </div>
              <div className="profile-modal-field">
                <label>Confirm new password</label>
                <input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                  placeholder="Re-enter new password"
                  required
                  minLength={6}
                />
              </div>
              <div className="profile-modal-actions">
                <button type="button" onClick={onClose}>Cancel</button>
                <button type="submit" disabled={saving}>{saving ? 'Updating...' : 'Change Password'}</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
