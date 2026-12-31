import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { Card } from '../common/Card';

const Page = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing(6)};
  background: ${({ theme }) => theme.colors.bg};
`;

const Logo = styled(Link)`
  font-size: ${({ theme }) => theme.typography.sizes.xxl};
  font-weight: ${({ theme }) => theme.typography.weights.bold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing(6)};
  &:hover { text-decoration: none; }
`;

const AuthCard = styled(Card)`
  width: 100%;
  max-width: 400px;
`;

const Title = styled.h1`
  margin: 0 0 ${({ theme }) => theme.spacing(1)};
  font-size: ${({ theme }) => theme.typography.sizes.xxl};
`;

const Subtitle = styled.p`
  margin: 0 0 ${({ theme }) => theme.spacing(6)};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
`;

export const FormError = styled.p`
  margin: 0 0 ${({ theme }) => theme.spacing(4)};
  padding: ${({ theme }) => `${theme.spacing(2.5)} ${theme.spacing(3)}`};
  background: ${({ theme }) => theme.colors.danger}14;
  border: 1px solid ${({ theme }) => theme.colors.danger}55;
  border-radius: ${({ theme }) => theme.radii.md};
  color: ${({ theme }) => theme.colors.danger};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
`;

export const FormNote = styled(FormError)`
  background: ${({ theme }) => theme.colors.success}14;
  border-color: ${({ theme }) => theme.colors.success}55;
  color: ${({ theme }) => theme.colors.success};
`;

export const AuthFooter = styled.p`
  margin-top: ${({ theme }) => theme.spacing(5)};
  text-align: center;
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

export const OrDivider = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing(3)};
  margin: ${({ theme }) => `${theme.spacing(4)} 0`};
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  &::before, &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: ${({ theme }) => theme.colors.border};
  }
`;

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <Page>
      <Logo to="/">Creative Studio</Logo>
      <AuthCard>
        <Title>{title}</Title>
        <Subtitle>{subtitle}</Subtitle>
        {children}
      </AuthCard>
    </Page>
  );
}
