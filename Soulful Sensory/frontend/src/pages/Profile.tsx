import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../api/client';
import { PATIENT_LIFE_STAGE_OPTIONS } from '../config/patientProfile';
import { toDateInputValue, ageFromDateInput } from '../utils/patientDemographics';
import styles from './Profile.module.css';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState({ firstName: '', lastName: '' });
  const [patientExtra, setPatientExtra] = useState({
    phone: '',
    dateOfBirth: '',
    lifeStage: '',
  });
  const [password, setPassword] = useState({ current: '', new: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isPatient = user?.role === 'PATIENT';

  const agePreview = useMemo(() => {
    if (!patientExtra.dateOfBirth) return null;
    return ageFromDateInput(patientExtra.dateOfBirth);
  }, [patientExtra.dateOfBirth]);

  useEffect(() => {
    if (user) {
      setProfile({ firstName: user.firstName, lastName: user.lastName });
      if (user.patientProfile) {
        setPatientExtra({
          phone: user.patientProfile.phone ?? '',
          dateOfBirth: toDateInputValue(user.patientProfile.dateOfBirth),
          lifeStage: user.patientProfile.lifeStage ?? '',
        });
      } else {
        setPatientExtra({ phone: '', dateOfBirth: '', lifeStage: '' });
      }
    }
  }, [user]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const body: Record<string, string> = {
        firstName: profile.firstName.trim(),
        lastName: profile.lastName.trim(),
      };
      if (isPatient && user?.patientProfile) {
        body.phone = patientExtra.phone.trim();
        body.dateOfBirth = patientExtra.dateOfBirth.trim();
        body.lifeStage = patientExtra.lifeStage;
        if (!patientExtra.dateOfBirth.trim()) {
          setMessage({ type: 'error', text: 'Date of birth is required for your profile.' });
          setSaving(false);
          return;
        }
        if (ageFromDateInput(patientExtra.dateOfBirth) == null) {
          setMessage({ type: 'error', text: 'Please enter a valid date of birth.' });
          setSaving(false);
          return;
        }
        if (!patientExtra.lifeStage) {
          setMessage({ type: 'error', text: 'Please select your situation (professional, in school, etc.).' });
          setSaving(false);
          return;
        }
        const p = patientExtra.phone.trim();
        if (p.length > 0 && (p.length < 5 || p.length > 40)) {
          setMessage({ type: 'error', text: 'Phone must be between 5 and 40 characters.' });
          setSaving(false);
          return;
        }
      }
      await api('/users/profile', {
        method: 'PATCH',
        body: JSON.stringify(body),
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
            Surname
            <input
              value={profile.lastName}
              onChange={(e) => setProfile((p) => ({ ...p, lastName: e.target.value }))}
              required
            />
          </label>
          {isPatient && user.patientProfile && (
            <>
              <label>
                Date of birth
                <input
                  type="date"
                  value={patientExtra.dateOfBirth}
                  onChange={(e) => setPatientExtra((x) => ({ ...x, dateOfBirth: e.target.value }))}
                  required
                />
              </label>
              {agePreview != null && <p className={styles.ageHint}>Age: {agePreview} years</p>}
              <label>
                Telephone number
                <input
                  type="tel"
                  value={patientExtra.phone}
                  onChange={(e) => setPatientExtra((x) => ({ ...x, phone: e.target.value }))}
                  required
                  minLength={5}
                  maxLength={40}
                />
              </label>
              <label>
                I am…
                <select
                  value={patientExtra.lifeStage}
                  onChange={(e) => setPatientExtra((x) => ({ ...x, lifeStage: e.target.value }))}
                  required
                >
                  <option value="" disabled>
                    Select one
                  </option>
                  {PATIENT_LIFE_STAGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          {isPatient && !user.patientProfile && (
            <p className={styles.ageHint}>
              Your patient profile record is missing. Please contact support if you need help completing your details.
            </p>
          )}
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
              minLength={8}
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
