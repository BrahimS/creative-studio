import { useState, type FormEvent } from 'react';
import styled from 'styled-components';
import { NavBar } from '../components/common/NavBar';
import { Card, CardTitle } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Field, Input, InputWrapper, Label, PasswordToggle, HelperText } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { FormError, FormNote } from '../components/auth/AuthLayout';
import { Spinner } from '../components/common/Spinner';
import { useAuth } from '../hooks/useAuth';
import { authService, authErrorMessage } from '../services/authService';
import { storageService } from '../services/storageService';

const Page = styled.main`
  max-width: 640px;
  margin: 0 auto;
  padding: ${({ theme }) => `${theme.spacing(8)} ${theme.spacing(6)}`};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing(6)};
`;

const AvatarRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing(4)};
  margin-bottom: ${({ theme }) => theme.spacing(4)};
`;

const Avatar = styled.img`
  width: 64px; height: 64px; border-radius: 50%; object-fit: cover;
  border: 1px solid ${({ theme }) => theme.colors.border};
`;

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [name, setName] = useState(user?.displayName ?? '');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [delPw, setDelPw] = useState('');

  if (!user) return null;

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(''); setErr('');
    try {
      await authService.updateProfile(user, { displayName: name.trim() });
      await refreshProfile();
      setMsg('Profile updated.');
    } catch (e2) { setErr(authErrorMessage(e2)); }
    setBusy(false);
  };

  const uploadAvatar = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true); setErr('');
    try {
      const url = await storageService.uploadAvatar(user.uid, file);
      await authService.updateProfile(user, { photoURL: url });
      await refreshProfile();
      setMsg('Photo updated.');
    } catch (e2) { setErr(authErrorMessage(e2)); }
    setBusy(false);
  };

  const changePw = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setPwMsg(''); setPwErr('');
    try {
      await authService.changePassword(user, curPw, newPw);
      setPwMsg('Password changed.');
      setCurPw(''); setNewPw('');
    } catch (e2) { setPwErr(authErrorMessage(e2)); }
    setBusy(false);
  };

  const deleteAccount = async () => {
    setBusy(true);
    try {
      await authService.deleteAccount(user, delPw || undefined);
    } catch (e2) {
      setErr(authErrorMessage(e2));
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  return (
    <>
      <NavBar />
      <Page>
        <Card>
          <CardTitle>Profile</CardTitle>
          {msg && <FormNote>{msg}</FormNote>}
          {err && <FormError role="alert">{err}</FormError>}
          <AvatarRow>
            {user.photoURL && <Avatar src={user.photoURL} alt="" />}
            <div>
              <Label htmlFor="avatar" style={{ cursor: 'pointer', color: 'var(--ac, #4f46e5)' }}>
                Upload photo
              </Label>
              <input id="avatar" type="file" accept="image/*" hidden
                onChange={(e) => uploadAvatar(e.target.files?.[0])} />
              <HelperText>{user.email} {user.emailVerified ? '· verified' : '· unverified'}</HelperText>
            </div>
          </AvatarRow>
          <form onSubmit={saveProfile}>
            <Field>
              <Label htmlFor="displayName">Display name</Label>
              <Input id="displayName" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Button type="submit" disabled={busy}>{busy ? <Spinner $size={16} /> : 'Save profile'}</Button>
          </form>
        </Card>

        <Card>
          <CardTitle>Change password</CardTitle>
          {pwMsg && <FormNote>{pwMsg}</FormNote>}
          {pwErr && <FormError role="alert">{pwErr}</FormError>}
          <form onSubmit={changePw}>
            <Field>
              <Label htmlFor="curPw">Current password</Label>
              <InputWrapper>
                <Input id="curPw" type={showPw ? 'text' : 'password'} value={curPw}
                  onChange={(e) => setCurPw(e.target.value)} autoComplete="current-password" />
                <PasswordToggle type="button" onClick={() => setShowPw((v) => !v)}>{showPw ? 'Hide' : 'Show'}</PasswordToggle>
              </InputWrapper>
            </Field>
            <Field>
              <Label htmlFor="newPw">New password</Label>
              <Input id="newPw" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} autoComplete="new-password" />
            </Field>
            <Button type="submit" $variant="secondary" disabled={busy || !curPw || newPw.length < 6}>
              Update password
            </Button>
          </form>
        </Card>

        <Card>
          <CardTitle>Danger zone</CardTitle>
          <HelperText style={{ marginBottom: 12 }}>Deleting your account removes your profile and cloud artworks.</HelperText>
          <Button $variant="danger" onClick={() => setConfirmDelete(true)}>Delete account</Button>
        </Card>
      </Page>

      <Modal open={confirmDelete} title="Delete account" onClose={() => setConfirmDelete(false)}
        actions={
          <>
            <Button $variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button $variant="danger" onClick={deleteAccount} disabled={busy}>Delete permanently</Button>
          </>
        }>
        <Field>
          <Label>Confirm with your password (email accounts)</Label>
          <Input type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} />
        </Field>
      </Modal>
    </>
  );
}
