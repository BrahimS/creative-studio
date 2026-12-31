import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthLayout, AuthFooter, FormError, OrDivider } from '../components/auth/AuthLayout';
import { Button } from '../components/common/Button';
import { Field, Input, InputWrapper, Label, PasswordToggle } from '../components/common/Input';
import { Spinner } from '../components/common/Spinner';
import { authService, authErrorMessage } from '../services/authService';
import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { configured } = useAuth();
  const from = (location.state as { from?: string })?.from ?? '/dashboard';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Enter your email and password.'); return; }
    setLoading(true);
    try {
      await authService.signIn(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    setError('');
    setLoading(true);
    try {
      await authService.signInWithGoogle();
      navigate(from, { replace: true });
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your creative workspace">
      {!configured && <FormError>Firebase is not configured. Copy .env.example to .env.local and fill in your project keys.</FormError>}
      {error && <FormError role="alert">{error}</FormError>}
      <form onSubmit={submit}>
        <Field>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </Field>
        <Field>
          <Label htmlFor="password">Password</Label>
          <InputWrapper>
            <Input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            <PasswordToggle type="button" onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? 'Hide' : 'Show'}
            </PasswordToggle>
          </InputWrapper>
        </Field>
        <Button type="submit" $fullWidth disabled={loading || !configured}>
          {loading ? <Spinner $size={16} /> : 'Sign in'}
        </Button>
      </form>
      <OrDivider>or</OrDivider>
      <Button $variant="secondary" $fullWidth onClick={google} disabled={loading || !configured}>
        Continue with Google
      </Button>
      <AuthFooter>
        <Link to="/forgot-password">Forgot password?</Link>
        {' · '}No account? <Link to="/register">Sign up</Link>
      </AuthFooter>
    </AuthLayout>
  );
}
