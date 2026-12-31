import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { NavBar } from '../components/common/NavBar';
import { Button } from '../components/common/Button';
import { useAuth } from '../hooks/useAuth';

const Hero = styled.section`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: ${({ theme }) => `${theme.spacing(24)} ${theme.spacing(6)}`};
  gap: ${({ theme }) => theme.spacing(6)};
`;

const H1 = styled.h1`
  margin: 0;
  font-size: clamp(2.5rem, 6vw, 4.5rem);
  line-height: 1.05;
  max-width: 16ch;
  background: linear-gradient(120deg, ${({ theme }) => theme.colors.primary}, ${({ theme }) => theme.colors.accent});
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
`;

const Lead = styled.p`
  margin: 0;
  max-width: 56ch;
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.typography.sizes.lg};
`;

const FeatureGrid = styled.section`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: ${({ theme }) => theme.spacing(5)};
  max-width: 1000px;
  margin: 0 auto;
  padding: ${({ theme }) => `${theme.spacing(10)} ${theme.spacing(6)} ${theme.spacing(20)}`};
`;

const Feature = styled.div`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: ${({ theme }) => theme.spacing(6)};
  h3 { margin: 0 0 ${({ theme }) => theme.spacing(2)}; font-size: ${({ theme }) => theme.typography.sizes.lg}; }
  p { margin: 0; color: ${({ theme }) => theme.colors.textSecondary}; font-size: ${({ theme }) => theme.typography.sizes.sm}; }
`;

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  return (
    <>
      <NavBar />
      <Hero>
        <H1>Draw anywhere. Sync everywhere.</H1>
        <Lead>
          A professional digital canvas with pressure-sensitive brushes, layers,
          and offline-first cloud sync — right in your browser.
        </Lead>
        <div style={{ display: 'flex', gap: 12 }}>
          <Button $size="lg" onClick={() => navigate(user ? '/dashboard' : '/register')}>
            {user ? 'Open my workspace' : 'Start creating — free'}
          </Button>
          <Button $size="lg" $variant="secondary" onClick={() => navigate(user ? '/dashboard' : '/login')}>
            Sign in
          </Button>
        </div>
      </Hero>
      <FeatureGrid>
        <Feature><h3>Real brushes</h3><p>Pencil, ink, paint and airbrush with pressure-sensitive size and opacity via the Pointer Events API.</p></Feature>
        <Feature><h3>Layers</h3><p>Stack, reorder and blend layers with 12 compositing modes.</p></Feature>
        <Feature><h3>Offline-first</h3><p>Keep drawing without a connection — IndexedDB keeps your work safe and syncs when you return.</p></Feature>
        <Feature><h3>Cloud sync</h3><p>Artworks, brushes and palettes live in Firebase, versioned and conflict-aware.</p></Feature>
      </FeatureGrid>
    </>
  );
}
