import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('credentials'); // 'credentials' | 'calendar'
  const [calendars, setCalendars] = useState([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState(null);
  const { getCalendarsForUser, login } = useAuth();
  const navigate = useNavigate();

  const handleSubmitCredentials = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await getCalendarsForUser(email, password);
      if (data.calendars.length === 1) {
        await login(email, password, data.calendars[0].id);
        navigate('/');
      } else {
        setCalendars(data.calendars);
        setSelectedCalendarId(data.calendars[0]?.id || null);
        setStep('calendar');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitCalendar = async (e) => {
    e.preventDefault();
    if (!selectedCalendarId) return;
    setError('');
    setLoading(true);
    try {
      await login(email, password, selectedCalendarId);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setStep('credentials');
    setCalendars([]);
    setSelectedCalendarId(null);
    setError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>IRIS</h1>
        <p className="auth-subtitle">Practice Management</p>

        {step === 'credentials' ? (
          <form onSubmit={handleSubmitCredentials}>
            {error && <div className="auth-error">{error}</div>}
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            <button type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmitCalendar}>
            {error && <div className="auth-error">{error}</div>}
            <p className="auth-calendar-prompt">Select which calendar to open:</p>
            <div className="auth-calendar-list">
              {calendars.map((cal) => (
                <label key={cal.id} className="auth-calendar-option">
                  <input
                    type="radio"
                    name="calendar"
                    value={cal.id}
                    checked={selectedCalendarId === cal.id}
                    onChange={() => setSelectedCalendarId(cal.id)}
                  />
                  <span>{cal.name}</span>
                </label>
              ))}
            </div>
            <div className="auth-calendar-actions">
              <button type="button" className="auth-back-btn" onClick={handleBack}>
                Back
              </button>
              <button type="submit" disabled={loading || !selectedCalendarId}>
                {loading ? 'Opening...' : 'Open Calendar'}
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
}
