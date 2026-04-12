import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { PATIENT_LIFE_STAGE_OPTIONS } from '../config/patientProfile';
import { ageFromDateInput } from '../utils/patientDemographics';
import styles from './Auth.module.css';
import ThemeToggle from '../components/ThemeToggle';

type RegisterRole = 'PATIENT' | 'THERAPIST' | null;

export default function Register() {
  const [registerAs, setRegisterAs] = useState<RegisterRole>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [lifeStage, setLifeStage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, user } = useAuth();
  const navigate = useNavigate();

  const agePreview = useMemo(() => {
    if (!dateOfBirth) return null;
    return ageFromDateInput(dateOfBirth);
  }, [dateOfBirth]);

  if (user) {
    navigate('/', { replace: true });
    return null;
  }

  const handleSubmitPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!lifeStage) {
      setError('Please select whether you are a professional, in school, studying, or other.');
      return;
    }
    if (ageFromDateInput(dateOfBirth) == null) {
      setError('Please enter a valid date of birth.');
      return;
    }
    setLoading(true);
    try {
      await register({
        accountType: 'PATIENT',
        email,
        password,
        firstName,
        lastName,
        phone,
        dateOfBirth,
        lifeStage,
      });
      navigate('/', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitTherapist = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({
        accountType: 'THERAPIST',
        email,
        password,
        firstName,
        lastName,
      });
      navigate('/', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const goBackToRoleChoice = () => {
    setRegisterAs(null);
    setError('');
  };

  return (
    <div className={styles.page}>
      <div className={styles.themeCorner}>
        <ThemeToggle variant="auth" />
      </div>
      <div className={styles.card}>
        <h1>Soulful Sensory Lab</h1>
        {registerAs === null ? (
          <>
            <p className={styles.subtitle}>Create your account — I am registering as…</p>
            <div className={styles.roleChoice}>
              <button
                type="button"
                className={styles.roleOption}
                onClick={() => setRegisterAs('PATIENT')}
              >
                <span className={styles.roleOptionTitle}>Patient</span>
                <span className={styles.roleOptionHint}>
                  Access assessments, reports, and your sensory profile.
                </span>
              </button>
              <button
                type="button"
                className={styles.roleOption}
                onClick={() => setRegisterAs('THERAPIST')}
              >
                <span className={styles.roleOptionTitle}>Therapist</span>
                <span className={styles.roleOptionHint}>
                  Manage patients, codes, and clinical workflows.
                </span>
              </button>
            </div>
          </>
        ) : registerAs === 'PATIENT' ? (
          <>
            <p className={styles.subtitle}>Patient registration</p>
            <button type="button" className={styles.backLink} onClick={goBackToRoleChoice}>
              ← Change account type
            </button>
            <form onSubmit={handleSubmitPatient} className={styles.form}>
              {error && <div className={styles.error}>{error}</div>}
              <input
                type="text"
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                autoComplete="given-name"
              />
              <input
                type="text"
                placeholder="Surname"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                autoComplete="family-name"
              />
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                required
                aria-label="Date of birth"
              />
              {agePreview != null && (
                <p className={styles.ageHint}>Age: {agePreview} years (from date of birth)</p>
              )}
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
              <input
                type="tel"
                placeholder="Telephone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                autoComplete="tel"
                minLength={5}
                maxLength={40}
              />
              <select
                value={lifeStage}
                onChange={(e) => setLifeStage(e.target.value)}
                aria-label="Your situation"
              >
                <option value="" disabled>
                  I am…
                </option>
                {PATIENT_LIFE_STAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <input
                type="password"
                placeholder="Password (min 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
              />
              <button type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Register'}
              </button>
            </form>
          </>
        ) : (
          <>
            <p className={styles.subtitle}>Therapist registration</p>
            <button type="button" className={styles.backLink} onClick={goBackToRoleChoice}>
              ← Change account type
            </button>
            <form onSubmit={handleSubmitTherapist} className={styles.form}>
              {error && <div className={styles.error}>{error}</div>}
              <input
                type="text"
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                autoComplete="given-name"
              />
              <input
                type="text"
                placeholder="Surname"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                autoComplete="family-name"
              />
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
                placeholder="Password (min 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
              />
              <button type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Register'}
              </button>
            </form>
          </>
        )}
        <p className={styles.footer}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
