import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout, AuthFooter, FormError, OrDivider } from '../components/auth/AuthLayout';
import { Button } from '../components/common/Button';
import { Field, Input, InputWrapper, Label, PasswordToggle, HelperText, ErrorText } from '../components/common/Input';
import { Spinner } from '../components/common/Spinner';
import { authService, authErrorMessage } from '../services/authService';
import { useAuth } from '../hooks/useAuth';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { configured } = useAuth();

  const passwordError = password && password.length < 6 ? 'At least 6 characters.' : '';
  const confirmError = confirm && confirm !== password ? 'Passwords do not match.' : '';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email || !password) { setError('Please fill in all fields.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setLoading(true);
    try {
      await authService.register(email, password, name.trim());
      navigate('/verify-email');
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    setLoading(true);
    try {
      await authService.signInWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start drawing in the cloud">
      {error && <FormError role="alert">{error}</FormError>}
      <form onSubmit={submit}>
        <Field>
          <Label htmlFor="name">Display name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada Lovelace" />
        </Field>
        <Field>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </Field>
        <Field>
          <Label htmlFor="password">Password</Label>
          <InputWrapper>
            <Input id="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
              $error={!!passwordError} value={password} onChange={(e) => setPassword(e.target.value)} />
            <PasswordToggle type="button" onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? 'Hide' : 'Show'}
            </PasswordToggle>
          </InputWrapper>
          {passwordError ? <ErrorText>{passwordError}</ErrorText> : <HelperText>At least 6 characters.</HelperText>}
        </Field>
        <Field>
          <Label htmlFor="confirm">Confirm password</Label>
          <Input id="confirm" type="password" autoComplete="new-password" $error={!!confirmError}
            value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          {confirmError && <ErrorText>{confirmError}</ErrorText>}
        </Field>
        <Button type="submit" $fullWidth disabled={loading || !configured}>
          {loading ? <Spinner $size={16} /> : 'Create account'}
        </Button>
      </form>
      <OrDivider>or</OrDivider>
      <Button $variant="secondary" $fullWidth onClick={google} disabled={loading || !configured}>
        Continue with Google
      </Button>
      <AuthFooter>Already registered? <Link to="/login">Sign in</Link></AuthFooter>
    </AuthLayout>
  );
}
