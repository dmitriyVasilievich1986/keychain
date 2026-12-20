/**
 * Tests for App routing: lazy pages, redirects (old paths land on the vault), and the auth guard on
 * protected routes.
 */

import { cleanup, render, screen } from '@testing-library/react';
import Cookies from 'js-cookie';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { usePasswordsStore } from '@store/passwords';
import { useUserStore } from '@store/user';

import App from './App';

vi.mock('@pages/login', () => ({ Login: () => <div>login page</div> }));
vi.mock('@pages/vault', () => ({
  Vault: (props: { mode?: string }) => (
    <div>{props.mode ? `vault ${props.mode} page` : 'vault page'}</div>
  ),
}));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

describe('App', () => {
  afterEach(() => {
    cleanup();
    Cookies.remove('accessToken');
  });

  it('renders the login page', async () => {
    renderAt('/login');

    expect(await screen.findByText('login page')).toBeInTheDocument();
  });

  describe('with a session', () => {
    it.each([
      ['/', 'vault page'],
      ['/vault', 'vault page'],
      ['/vault/new', 'vault create page'],
      ['/vault/7', 'vault page'],
      ['/vault/7/edit', 'vault edit page'],
      ['/does-not-exist', 'vault page'],
      // The old MUI pages are gone; their paths land on the vault.
      ['/password', 'vault page'],
      ['/password/7', 'vault page'],
      ['/password/create', 'vault page'],
      ['/profile', 'vault page'],
    ])('renders %s as the %s', async (path, page) => {
      Cookies.set('accessToken', 'token-123');

      renderAt(path);

      expect(await screen.findByText(page)).toBeInTheDocument();
    });
  });

  describe('without a session', () => {
    it.each(['/', '/vault', '/vault/new', '/vault/7', '/vault/7/edit', '/password'])(
      'redirects %s to the login page',
      async (path) => {
        renderAt(path);

        expect(await screen.findByText('login page')).toBeInTheDocument();
      }
    );

    // Regression: ProtectedRoute used to clear the stores during render, which re-rendered it in
    // a loop until React aborted with "Maximum update depth exceeded".
    it('clears the stores without a render loop', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const reported: unknown[] = [];
      const onError = (event: ErrorEvent) => reported.push(event.error);
      window.addEventListener('error', onError);
      useUserStore.setState({
        user: { id: 'u-1', name: 'Alice', createdAt: '2026-01-01T00:00:00Z' },
      });
      usePasswordsStore.setState({
        passwords: [{ id: 'p-1', name: 'GitHub', imageUrl: 'github.png' }],
      });

      try {
        renderAt('/vault');

        expect(await screen.findByText('login page')).toBeInTheDocument();
        expect(useUserStore.getState().user).toBeNull();
        expect(usePasswordsStore.getState().passwords).toEqual([]);
        expect(consoleError).not.toHaveBeenCalled();
        expect(reported).toEqual([]);
      } finally {
        window.removeEventListener('error', onError);
        consoleError.mockRestore();
      }
    });
  });
});
