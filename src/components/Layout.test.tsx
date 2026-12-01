import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { AuthProvider } from '../auth/AuthContext';
import { Layout } from './Layout';

describe('Layout', () => {
  it('toggles mobile hamburger drawer to show and close navigation options', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<div>Home</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    const openBtn = screen.getByRole('button', { name: /open menu/i });
    fireEvent.click(openBtn);

    expect(screen.getAllByText('Queue').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Settings').length).toBeGreaterThanOrEqual(2);

    const closeButtons = screen.getAllByRole('button', { name: /close menu/i });
    fireEvent.click(closeButtons[0]);

    expect(screen.getByRole('button', { name: /open menu/i })).toBeInTheDocument();
  });
});
