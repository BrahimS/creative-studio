import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { NavBar } from '../components/common/NavBar';
import { Card, CardTitle } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Field, Label, Select } from '../components/common/Input';
import { FormNote } from '../components/auth/AuthLayout';
import { useAuth } from '../hooks/useAuth';
import { useTheme, type ThemeMode } from '../contexts/ThemeContext';
import { firestoreService } from '../services/firestoreService';
import { defaultPreferences, type UserPreferences } from '../types/user';

const Page = styled.main`
  max-width: 640px;
  margin: 0 auto;
  padding: ${({ theme }) => `${theme.spacing(8)} ${theme.spacing(6)}`};
`;

export default function SettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { mode, setMode } = useTheme();
  const [prefs, setPrefs] = useState<UserPreferences>(profile?.preferences ?? defaultPreferences);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile?.preferences) setPrefs(profile.preferences);
  }, [profile]);

  const save = async () => {
    if (!user) return;
    try {
      await firestoreService.updatePreferences(user.uid, prefs);
      await refreshProfile();
    } catch { /* offline — preferences stay local this session */ }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const set = <K extends keyof UserPreferences>(k: K, v: UserPreferences[K]) =>
    setPrefs((p) => ({ ...p, [k]: v }));

  return (
    <>
      <NavBar />
      <Page>
        <Card>
          <CardTitle>Preferences</CardTitle>
          {saved && <FormNote>Saved.</FormNote>}
          <Field>
            <Label>Theme</Label>
            <Select value={mode} onChange={(e) => { setMode(e.target.value as ThemeMode); set('theme', e.target.value as ThemeMode); }}>
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </Select>
          </Field>
          <Field>
            <Label>Language</Label>
            <Select value={prefs.language} onChange={(e) => set('language', e.target.value)}>
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="es">Español</option>
            </Select>
          </Field>
          <Field>
            <Label>Default canvas size</Label>
            <Select
              value={`${prefs.defaultCanvasSize.width}x${prefs.defaultCanvasSize.height}`}
              onChange={(e) => {
                const [width, height] = e.target.value.split('x').map(Number);
                set('defaultCanvasSize', { width, height });
              }}>
              <option value="1024x1024">1024 × 1024</option>
              <option value="2048x2048">2048 × 2048</option>
              <option value="1920x1080">1920 × 1080</option>
              <option value="3000x2000">3000 × 2000</option>
            </Select>
          </Field>
          <Field>
            <Label>Default export format</Label>
            <Select value={prefs.defaultExportFormat}
              onChange={(e) => set('defaultExportFormat', e.target.value as UserPreferences['defaultExportFormat'])}>
              <option value="png">PNG</option>
              <option value="jpeg">JPEG</option>
              <option value="webp">WebP</option>
              <option value="pdf">PDF</option>
            </Select>
          </Field>
          <Field>
            <Label>
              <input type="checkbox" checked={prefs.autosaveEnabled}
                onChange={(e) => set('autosaveEnabled', e.target.checked)} /> Autosave while drawing
            </Label>
          </Field>
          <Button onClick={save}>Save preferences</Button>
        </Card>
      </Page>
    </>
  );
}
