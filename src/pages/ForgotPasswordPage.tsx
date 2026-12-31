import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout, AuthFooter, FormError, FormNote } from '../components/auth/AuthLayout';
import { Button } from '../components/common/Button';
import { Field, Input, Label } from '../components/common/Input';
import { Spinner } from '../components/common/Spinner';
import { authService, authErrorMessage } from '../services/authService';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authService.sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Reset password" subtitle="We'll email you a reset link">
      {error && <FormError role="alert">{error}</FormError>}
      {sent ? (
        <FormNote>Check your inbox — a reset link is on its way to {email}.</FormNote>
      ) : (
        <form onSubmit={submit}>
          <Field>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} required
              onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </Field>
          <Button type="submit" $fullWidth disabled={loading}>
            {loading ? <Spinner $size={16} /> : 'Send reset link'}
          </Button>
        </form>
      )}
      <AuthFooter><Link to="/login">← Back to sign in</Link></AuthFooter>
    </AuthLayout>
  );
}
