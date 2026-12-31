import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthLayout, AuthFooter, FormError, FormNote } from '../components/auth/AuthLayout';
import { Button } from '../components/common/Button';
import { Spinner } from '../components/common/Spinner';
import { authService, authErrorMessage } from '../services/authService';
import { useAuth } from '../hooks/useAuth';

export default function VerifyEmailPage() {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const resend = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await authService.sendVerificationEmail(user);
      setMessage('Verification email sent again.');
      setError('');
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const check = async () => {
    if (!user) return;
    setLoading(true);
    await user.reload();
    if (user.emailVerified) navigate('/dashboard');
    else setError('Email is not verified yet. Click the link in your inbox.');
    setLoading(false);
  };

  return (
    <AuthLayout title="Verify your email" subtitle={`We sent a link to ${user?.email ?? 'your inbox'}`}>
      {error && <FormError role="alert">{error}</FormError>}
      {message && <FormNote>{message}</FormNote>}
      <Button $fullWidth onClick={check} disabled={loading}>
        {loading ? <Spinner $size={16} /> : "I've verified — continue"}
      </Button>
      <Button $variant="ghost" $fullWidth onClick={resend} disabled={loading} style={{ marginTop: 8 }}>
        Resend email
      </Button>
      <AuthFooter>You can also continue and verify later — <a href="/dashboard" onClick={(e) => { e.preventDefault(); navigate('/dashboard'); }}>skip for now</a></AuthFooter>
    </AuthLayout>
  );
}
