import { useEffect, useRef, useState } from 'react';
import { KeyRound, Loader2, Mail } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function ForgotPassword({ open, handleClose }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const autoCloseTimer = useRef(null);

  // Reset state each time the dialog opens
  useEffect(() => {
    if (open) {
      setEmail('');
      setError('');
      setSuccess('');
    }
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  // Clear pending auto-close on unmount
  useEffect(() => () => clearTimeout(autoCloseTimer.current), []);

  if (!open) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (resetError) {
        setError(resetError.message);
      } else {
        setSuccess('A password reset link has been sent to your email.');
        autoCloseTimer.current = setTimeout(handleClose, 3000);
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="theme-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="auth-card" style={{ maxWidth: 400 }}>
        <div className="auth-header">
          <h1 className="auth-title" id="forgot-title">Reset password</h1>
          <p className="auth-subtitle">
            Enter your account&apos;s email address and we&apos;ll send you a link to reset your password.
          </p>
        </div>

        {error && (
          <div className="auth-alert auth-alert--error">
            <span>⚠</span>
            <span style={{ flex: 1 }}>{error}</span>
            <button type="button" onClick={() => setError('')} className="auth-alert-close">✕</button>
          </div>
        )}

        {success && (
          <div className="auth-alert auth-alert--success">
            <span>✓</span>
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <div className="auth-field">
            <label htmlFor="forgot-email" className="auth-label">Email</label>
            <div className="auth-input-wrap">
              <Mail size={16} className="auth-input-icon" />
              <input
                id="forgot-email"
                type="email"
                placeholder="your@email.com"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading || !!success}
                className="auth-input"
              />
            </div>
          </div>

          <button type="submit" disabled={loading || !!success} className="auth-submit-btn">
            {loading ? <Loader2 size={18} className="auth-spinner" /> : <KeyRound size={18} />}
            {loading ? 'Sending…' : 'Continue'}
          </button>

          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="auth-link-btn"
            style={{ margin: '0 auto' }}
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
}