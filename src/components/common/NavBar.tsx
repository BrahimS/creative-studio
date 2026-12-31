import { Link, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { authService } from '../../services/authService';
import { Button } from './Button';

const Bar = styled.header`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing(4)};
  padding: ${({ theme }) => `${theme.spacing(3)} ${theme.spacing(6)}`};
  background: ${({ theme }) => theme.colors.bgElevated};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  position: sticky;
  top: 0;
  z-index: ${({ theme }) => theme.zIndex.sticky};
`;

const Brand = styled(Link)`
  font-size: ${({ theme }) => theme.typography.sizes.lg};
  font-weight: ${({ theme }) => theme.typography.weights.bold};
  color: ${({ theme }) => theme.colors.text};
  &:hover { text-decoration: none; }
`;

const Nav = styled.nav`
  display: flex;
  gap: ${({ theme }) => theme.spacing(4)};
  flex: 1;
`;

const NavLink = styled(Link)`
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  &:hover { color: ${({ theme }) => theme.colors.text}; text-decoration: none; }
`;

const Avatar = styled.img`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
`;

export function NavBar() {
  const { user } = useAuth();
  const { resolved, setMode } = useTheme();
  const navigate = useNavigate();

  return (
    <Bar>
      <Brand to="/">Creative Studio</Brand>
      <Nav>
        {user && <NavLink to="/dashboard">My Artworks</NavLink>}
        {user && <NavLink to="/settings">Settings</NavLink>}
      </Nav>
      <Button $variant="ghost" $size="sm" onClick={() => setMode(resolved === 'dark' ? 'light' : 'dark')}>
        {resolved === 'dark' ? '☀ Light' : '☾ Dark'}
      </Button>
      {user ? (
        <>
          <Link to="/profile">
            {user.photoURL ? <Avatar src={user.photoURL} alt="" /> : <NavLink to="/profile" as="span">{user.displayName || user.email}</NavLink>}
          </Link>
          <Button $variant="secondary" $size="sm" onClick={() => authService.signOut().then(() => navigate('/'))}>
            Sign out
          </Button>
        </>
      ) : (
        <>
          <Button $variant="ghost" $size="sm" onClick={() => navigate('/login')}>Sign in</Button>
          <Button $size="sm" onClick={() => navigate('/register')}>Get started</Button>
        </>
      )}
    </Bar>
  );
}
