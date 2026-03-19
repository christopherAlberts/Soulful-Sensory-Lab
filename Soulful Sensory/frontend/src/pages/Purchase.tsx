import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import styles from './Purchase.module.css';

export default function Purchase() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [purchaseQty, setPurchaseQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      const r = await api<{ success: boolean; questionnaireResponseId: string; completed: boolean }>('/codes/redeem', {
        method: 'POST',
        body: JSON.stringify({
          code: code.trim().toUpperCase().replace(/\s/g, ''),
        }),
      });
      if (r.completed) {
        setMessage({ type: 'success', text: 'You already completed this questionnaire. View your report in the dashboard.' });
      } else {
        navigate(`/questionnaire/${r.questionnaireResponseId}`);
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async () => {
    setMessage(null);
    setLoading(true);
    try {
      const { url } = await api<{ url: string }>('/payments/create-checkout', {
        method: 'POST',
        body: JSON.stringify({ quantity: purchaseQty }),
      });
      if (url) window.location.href = url;
      else setMessage({ type: 'error', text: 'Payments are not configured' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <h1>Get Access</h1>
      <p className={styles.subtitle}>
        Redeem a code or purchase access to the sensory profile questionnaire.
      </p>

      <section className={styles.card}>
        <h2>Redeem Code</h2>
        <form onSubmit={handleRedeem}>
          <input
            type="text"
            placeholder="Enter code (e.g. ABCD-1234)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={styles.codeInput}
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Redeeming...' : 'Redeem'}
          </button>
        </form>
      </section>

      <section className={styles.card}>
        <h2>Purchase</h2>
        <p className={styles.price}>$29.99 per questionnaire</p>
        <div className={styles.qty}>
          <label>Quantity:</label>
          <select value={purchaseQty} onChange={(e) => setPurchaseQty(parseInt(e.target.value))}>
            {[1, 2, 3, 5, 10].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <button onClick={handlePurchase} disabled={loading} className={styles.purchaseBtn}>
          {loading ? 'Processing...' : 'Pay with Card'}
        </button>
        <p className={styles.note}>
          Note: Payments require Stripe configuration. In demo mode, use a therapist-assigned code.
        </p>
      </section>

      {message && (
        <div className={message.type === 'success' ? styles.success : styles.error}>
          {message.text}
        </div>
      )}
    </div>
  );
}
