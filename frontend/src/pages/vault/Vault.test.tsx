/**
 * Tests for the Vault page: loading items and the user, the sidebar list and search, the
 * selected item's fields with show/hide and copy, the edit screen, and the new item form.
 */

import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Cookies from 'js-cookie';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { usePasswordsStore, type Password, type PasswordSimple } from '@store/passwords';
import { useUserStore } from '@store/user';

import { Vault } from './Vault';

const { getPassword, getPasswords, getUser, navigate, patchPassword, postPassword } = vi.hoisted(
  () => ({
    getPassword: vi.fn(),
    postPassword: vi.fn(),
    getPasswords: vi.fn(),
    patchPassword: vi.fn(),
    getUser: vi.fn(),
    navigate: vi.fn(),
  })
);

vi.mock('@utils/apiClient/password', () => ({
  usePasswordAPIClient: () => ({ getPassword, getPasswords, patchPassword, postPassword }),
}));

vi.mock('@utils/apiClient/user', () => ({
  useUserAPIClient: () => ({ getUser }),
}));

vi.mock('react-router', async () => {
  const actual = await vi.importActual<typeof import('react-router')>('react-router');
  return { ...actual, useNavigate: () => navigate };
});

const T = '2026-01-01T00:00:00Z';

const items: PasswordSimple[] = [
  { id: 'vpn', name: 'VPN credentials', imageUrl: null },
  { id: 'cloud', name: 'Cloud console', imageUrl: null },
  { id: 'wifi', name: 'Wi-Fi access', imageUrl: null },
];

const vpn: Password = {
  id: 'vpn',
  name: 'VPN credentials',
  createdAt: T,
  updatedAt: T,
  imageUrl: null,
  userId: 'u-1',
  fields: [
    {
      name: 'Email',
      position: 1,
      values: [{ value: 'me@example.com', createdAt: T }],
      createdAt: T,
      updatedAt: T,
      deletedAt: null,
    },
    {
      name: 'Password',
      position: 0,
      values: [
        { value: 'old-secret', createdAt: T },
        { value: 'hunter2', createdAt: '2026-01-02T00:00:00Z' },
      ],
      createdAt: T,
      updatedAt: T,
      deletedAt: null,
    },
    {
      name: 'PIN',
      position: 2,
      values: [{ value: '1234', createdAt: T }],
      createdAt: T,
      updatedAt: T,
      deletedAt: '2026-01-03T00:00:00Z',
    },
  ],
};

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/vault" element={<Vault />} />
        <Route path="/vault/new" element={<Vault mode="create" />} />
        <Route path="/vault/:passwordId" element={<Vault />} />
        <Route path="/vault/:passwordId/edit" element={<Vault mode="edit" />} />
      </Routes>
    </MemoryRouter>
  );
}

function getRow(name: string) {
  return screen.getByText(name, { selector: 'span' }).parentElement as HTMLElement;
}

describe('Vault', () => {
  beforeEach(() => {
    usePasswordsStore.setState({ passwords: [], currentPassword: null });
    useUserStore.setState({ user: null });
    Cookies.set('accessToken', 'token-123');
    getPasswords.mockReset().mockResolvedValue({ data: items, metadata: {} });
    getPassword.mockReset().mockResolvedValue(vpn);
    patchPassword.mockReset();
    postPassword.mockReset();
    getUser.mockReset().mockResolvedValue({ id: 'u-1', name: 'macys', createdAt: T });
    navigate.mockReset();
  });

  afterEach(() => {
    cleanup();
    Cookies.remove('accessToken');
    vi.restoreAllMocks();
  });

  it('loads and lists the items and the signed-in user', async () => {
    renderAt('/vault');

    const list = await screen.findByRole('navigation', { name: 'Vault items' });
    expect(await within(list).findByRole('link', { name: /VPN credentials/ })).toHaveAttribute(
      'href',
      '/vault/vpn'
    );
    expect(within(list).getAllByRole('link')).toHaveLength(3);
    expect(within(list).getByText('3')).toBeInTheDocument();
    expect(await screen.findByText('macys')).toBeInTheDocument();
    expect(
      screen.getByText('Select an item from the list to see its credentials.')
    ).toBeInTheDocument();
    expect(getPassword).not.toHaveBeenCalled();
  });

  it('does not reload items or the user that are already in the stores', () => {
    usePasswordsStore.setState({ passwords: items });
    useUserStore.setState({ user: { id: 'u-1', name: 'macys', createdAt: T } });

    renderAt('/vault');

    expect(getPasswords).not.toHaveBeenCalled();
    expect(getUser).not.toHaveBeenCalled();
  });

  it('filters the list with the search box', async () => {
    const user = userEvent.setup();
    renderAt('/vault');
    const list = await screen.findByRole('navigation', { name: 'Vault items' });
    await within(list).findByRole('link', { name: /Cloud console/ });

    await user.type(screen.getByRole('searchbox', { name: 'Search items' }), 'WI-FI');

    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(within(list).getByRole('link', { name: /Wi-Fi access/ })).toBeInTheDocument();

    await user.clear(screen.getByRole('searchbox', { name: 'Search items' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search items' }), 'nothing');

    expect(within(list).queryAllByRole('link')).toHaveLength(0);
    expect(screen.getByText('No items match your search.')).toBeInTheDocument();
  });

  it('shows the selected item with its active fields hidden, in position order', async () => {
    renderAt('/vault/vpn');

    expect(await screen.findByRole('heading', { name: 'VPN credentials' })).toBeInTheDocument();
    expect(getPassword).toHaveBeenCalledWith('vpn');
    expect(screen.getByText('2 saved fields')).toBeInTheDocument();
    expect(screen.getByText('Values hidden')).toBeInTheDocument();
    expect(
      within(screen.getByRole('navigation', { name: 'Vault items' })).getByRole('link', {
        name: /VPN credentials/,
      })
    ).toHaveAttribute('aria-current', 'page');

    const rows = screen.getAllByRole('button', { name: /^Show / });
    expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual([
      'Show Password',
      'Show Email',
    ]);
    expect(screen.queryByText('PIN')).not.toBeInTheDocument();
    expect(screen.queryByText('hunter2')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Password hidden')).toHaveTextContent('•••••••');
  });

  it('shows and hides a value, toggling the "Values hidden" badge', async () => {
    const user = userEvent.setup();
    renderAt('/vault/vpn');
    await screen.findByRole('heading', { name: 'VPN credentials' });

    await user.click(screen.getByRole('button', { name: 'Show Password' }));

    expect(within(getRow('Password')).getByText('hunter2')).toBeInTheDocument();
    expect(screen.queryByText('old-secret')).not.toBeInTheDocument();
    expect(screen.queryByText('Values hidden')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hide Password' }));

    expect(screen.queryByText('hunter2')).not.toBeInTheDocument();
    expect(screen.getByText('Values hidden')).toBeInTheDocument();
  });

  it('copies a value without showing it', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    renderAt('/vault/vpn');
    await screen.findByRole('heading', { name: 'VPN credentials' });

    await user.click(screen.getByRole('button', { name: 'Copy Email' }));

    expect(writeText).toHaveBeenCalledWith('me@example.com');
    expect(await within(getRow('Email')).findByText('Copied')).toBeInTheDocument();
    expect(screen.queryByText('me@example.com')).not.toBeInTheDocument();
  });

  it('says so when copying fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    renderAt('/vault/vpn');
    await screen.findByRole('heading', { name: 'VPN credentials' });

    await user.click(screen.getByRole('button', { name: 'Copy Email' }));

    expect(await within(getRow('Email')).findByText('Copy failed')).toBeInTheDocument();
  });

  it('opens the edit screen and the new item form', async () => {
    const user = userEvent.setup();
    renderAt('/vault/vpn');
    await screen.findByRole('heading', { name: 'VPN credentials' });

    await user.click(screen.getByRole('button', { name: 'Edit item' }));
    expect(navigate).toHaveBeenCalledWith('/vault/vpn/edit');

    await user.click(screen.getByRole('button', { name: 'New item' }));
    expect(navigate).toHaveBeenCalledWith('/vault/new');
  });

  it('signs out: erases the token and goes to login with a redirect back', async () => {
    const user = userEvent.setup();
    renderAt('/vault/vpn');
    await screen.findByRole('heading', { name: 'VPN credentials' });
    expect(await screen.findByText('macys')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(Cookies.get('accessToken')).toBeUndefined();
    expect(navigate).toHaveBeenCalledWith('/login?redirectTo=%2Fvault%2Fvpn', { replace: true });
  });

  it('shows an error when the item fails to load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    getPassword.mockRejectedValue(new Error('boom'));

    renderAt('/vault/vpn');

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load this item.");
    await waitFor(() => expect(screen.queryByText('Values hidden')).not.toBeInTheDocument());
  });

  describe('edit screen', () => {
    function nameInputs() {
      return screen.getAllByRole('textbox', { name: /^Field \d+ name$/ }) as HTMLInputElement[];
    }

    it('lists the active fields in position order with masked values', async () => {
      renderAt('/vault/vpn/edit');

      expect(await screen.findByRole('heading', { name: 'Manage fields' })).toBeInTheDocument();
      expect(screen.getByText('Edit item')).toBeInTheDocument();
      expect(nameInputs().map((input) => input.value)).toEqual(['Password', 'Email']);
      const value = screen.getByLabelText('Field 1 value') as HTMLInputElement;
      expect(value).toHaveAttribute('type', 'password');
      expect(value.value).toBe('hunter2');
      expect(screen.getByRole('button', { name: 'Move Password up' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Move Email down' })).toBeDisabled();
      expect(screen.getByText('Values hidden')).toBeInTheDocument();
    });

    it('shows a value and hides the badge', async () => {
      const user = userEvent.setup();
      renderAt('/vault/vpn/edit');
      await screen.findByRole('heading', { name: 'Manage fields' });

      await user.click(screen.getByRole('button', { name: 'Show Email' }));

      expect(screen.getByLabelText('Field 2 value')).toHaveAttribute('type', 'text');
      expect(screen.getByRole('button', { name: 'Hide Email' })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
      expect(screen.queryByText('Values hidden')).not.toBeInTheDocument();
    });

    it('saves renames, moves, removals and new fields in one request', async () => {
      const user = userEvent.setup();
      const saved: Password = { ...vpn, updatedAt: '2026-02-01T00:00:00Z' };
      patchPassword.mockResolvedValue(saved);
      renderAt('/vault/vpn/edit');
      await screen.findByRole('heading', { name: 'Manage fields' });

      await user.clear(screen.getByLabelText('Field 2 name'));
      await user.type(screen.getByLabelText('Field 2 name'), 'Login');
      await user.click(screen.getByRole('button', { name: 'Move Login up' }));
      await user.click(screen.getByRole('button', { name: 'Remove Password' }));
      await user.click(screen.getByRole('button', { name: 'Add field' }));
      expect(screen.getByLabelText('Field 2 name')).toHaveFocus();
      await user.keyboard('Token');
      await user.type(screen.getByLabelText('Field 2 value'), 'abc');
      await user.click(screen.getByRole('button', { name: 'Save changes' }));

      await waitFor(() => expect(navigate).toHaveBeenCalledWith('/vault/vpn'));
      expect(patchPassword).toHaveBeenCalledTimes(1);
      const [id, request] = patchPassword.mock.calls[0];
      expect(id).toBe('vpn');
      expect(
        request.fields.map((field: { name: string; deletedAt: string | null }) => [
          field.name,
          field.deletedAt === null,
        ])
      ).toEqual([
        ['Login', true],
        ['Password', false],
        ['PIN', false],
        ['Token', true],
      ]);
      expect(usePasswordsStore.getState().currentPassword).toBe(saved);
    });

    it('previews the icon while its URL is filled in', async () => {
      const user = userEvent.setup();
      const { container } = renderAt('/vault/vpn/edit');
      await screen.findByRole('heading', { name: 'Manage fields' });
      const iconUrl = screen.getByLabelText('Icon URL');
      expect(iconUrl).toHaveValue('');
      expect(container.querySelector('main img[src^="https://"]')).not.toBeInTheDocument();

      await user.type(iconUrl, 'https://cdn.example.com/vpn.svg');

      expect(
        container.querySelector('main img[src="https://cdn.example.com/vpn.svg"]')
      ).toBeInTheDocument();

      await user.clear(iconUrl);

      expect(container.querySelector('main img[src^="https://"]')).not.toBeInTheDocument();
    });

    it('saves only the icon when only the icon changed', async () => {
      const user = userEvent.setup();
      patchPassword.mockResolvedValue({ ...vpn, imageUrl: 'https://cdn.example.com/vpn.svg' });
      renderAt('/vault/vpn/edit');
      await screen.findByRole('heading', { name: 'Manage fields' });

      await user.type(screen.getByLabelText('Icon URL'), ' https://cdn.example.com/vpn.svg ');
      await user.click(screen.getByRole('button', { name: 'Save changes' }));

      await waitFor(() => expect(navigate).toHaveBeenCalledWith('/vault/vpn'));
      expect(patchPassword).toHaveBeenCalledWith('vpn', {
        imageUrl: 'https://cdn.example.com/vpn.svg',
      });
    });

    it('removes the icon when its URL is cleared', async () => {
      const user = userEvent.setup();
      getPassword.mockResolvedValue({ ...vpn, imageUrl: 'vpn.png' });
      patchPassword.mockResolvedValue({ ...vpn, imageUrl: null });
      renderAt('/vault/vpn/edit');
      await screen.findByRole('heading', { name: 'Manage fields' });
      expect(screen.getByLabelText('Icon URL')).toHaveValue('vpn.png');

      await user.clear(screen.getByLabelText('Icon URL'));
      await user.click(screen.getByRole('button', { name: 'Save changes' }));

      await waitFor(() => expect(patchPassword).toHaveBeenCalledWith('vpn', { imageUrl: null }));
    });

    it('requires a name and a value for every field', async () => {
      const user = userEvent.setup();
      renderAt('/vault/vpn/edit');
      await screen.findByRole('heading', { name: 'Manage fields' });

      await user.clear(screen.getByLabelText('Field 1 name'));
      await user.click(screen.getByRole('button', { name: 'Save changes' }));

      expect(screen.getByRole('alert')).toHaveTextContent('Every field needs a name and a value.');
      expect(screen.getByLabelText('Field 1 name')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText('Field 1 value')).not.toHaveAttribute('aria-invalid');
      expect(patchPassword).not.toHaveBeenCalled();
    });

    it('returns to the item without a request when nothing changed', async () => {
      const user = userEvent.setup();
      renderAt('/vault/vpn/edit');
      await screen.findByRole('heading', { name: 'Manage fields' });

      await user.click(screen.getByRole('button', { name: 'Save changes' }));

      expect(navigate).toHaveBeenCalledWith('/vault/vpn');
      expect(patchPassword).not.toHaveBeenCalled();
    });

    it('keeps the edits and shows an error when saving fails', async () => {
      const user = userEvent.setup();
      vi.spyOn(console, 'error').mockImplementation(() => {});
      patchPassword.mockRejectedValue(new Error('boom'));
      renderAt('/vault/vpn/edit');
      await screen.findByRole('heading', { name: 'Manage fields' });

      await user.click(screen.getByRole('button', { name: 'Remove Email' }));
      await user.click(screen.getByRole('button', { name: 'Save changes' }));

      expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save your changes.");
      expect(nameInputs().map((input) => input.value)).toEqual(['Password']);
      expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
      expect(navigate).not.toHaveBeenCalled();
    });

    it('cancels without saving', async () => {
      const user = userEvent.setup();
      renderAt('/vault/vpn/edit');
      await screen.findByRole('heading', { name: 'Manage fields' });

      await user.click(screen.getByRole('button', { name: 'Remove Email' }));
      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(navigate).toHaveBeenCalledWith('/vault/vpn');
      expect(patchPassword).not.toHaveBeenCalled();
    });
  });

  describe('new item form', () => {
    async function renderForm() {
      renderAt('/vault/new');
      await screen.findByRole('heading', { name: 'New Item' });
    }

    it('shows the form with one empty field and New Item in the breadcrumb', async () => {
      await renderForm();

      const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
      expect(within(breadcrumb).getByText('New Item')).toHaveAttribute('aria-current', 'page');
      expect(screen.getByLabelText('Item name')).toHaveValue('');
      expect(screen.getByLabelText('Field name')).toHaveValue('');
      expect(screen.getByLabelText('Value')).toHaveValue('');
      expect(screen.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument();
      expect(screen.queryByText('Values hidden')).not.toBeInTheDocument();
      expect(getPassword).not.toHaveBeenCalled();
    });

    it('creates the item with its filled-in fields and opens it', async () => {
      const user = userEvent.setup();
      const created: Password = { ...vpn, id: 'new-id', name: 'Work VPN', fields: [] };
      postPassword.mockResolvedValue(created);
      await renderForm();

      await user.type(screen.getByLabelText('Item name'), '  Work VPN ');
      await user.type(screen.getByLabelText('Field name'), 'Password');
      await user.type(screen.getByLabelText('Value'), 's3cret');
      await user.click(screen.getByRole('button', { name: 'Add field' }));
      expect(screen.getByLabelText('Field name 2')).toHaveFocus();
      await user.click(screen.getByRole('button', { name: 'Add field' }));
      await user.type(screen.getByLabelText('Field name 3'), 'Email');
      await user.type(screen.getByLabelText('Value 3'), 'me@example.com');
      await user.click(screen.getByRole('button', { name: 'Save item' }));

      await waitFor(() => expect(navigate).toHaveBeenCalledWith('/vault/new-id'));
      const [request] = postPassword.mock.calls[0];
      expect(request.name).toBe('Work VPN');
      expect(request.imageUrl).toBeNull();
      expect(
        request.fields.map((field: { name: string; values: { value: string }[] }) => [
          field.name,
          field.values.map((value) => value.value),
        ])
      ).toEqual([
        ['Password', ['s3cret']],
        ['Email', ['me@example.com']],
      ]);
      expect(usePasswordsStore.getState().currentPassword).toBe(created);
      expect(usePasswordsStore.getState().passwords.at(-1)).toBe(created);
    });

    it('previews the icon and saves it with the new item', async () => {
      const user = userEvent.setup();
      postPassword.mockResolvedValue({ ...vpn, id: 'new-id', name: 'Work VPN', fields: [] });
      await renderForm();
      expect(screen.getByLabelText('Icon URL')).toHaveValue('');
      expect(document.querySelector('main img[src^="https://"]')).not.toBeInTheDocument();

      await user.type(screen.getByLabelText('Item name'), 'Work VPN');
      await user.type(screen.getByLabelText('Icon URL'), ' https://cdn.example.com/vpn.svg ');

      expect(
        document.querySelector('main img[src="https://cdn.example.com/vpn.svg"]')
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Save item' }));

      await waitFor(() => expect(navigate).toHaveBeenCalledWith('/vault/new-id'));
      expect(postPassword.mock.calls[0][0].imageUrl).toBe('https://cdn.example.com/vpn.svg');
    });

    it('requires an item name and both parts of a started field', async () => {
      const user = userEvent.setup();
      await renderForm();

      await user.type(screen.getByLabelText('Field name'), 'PIN');
      await user.click(screen.getByRole('button', { name: 'Save item' }));

      expect(screen.getByRole('alert')).toHaveTextContent('Give the item a name');
      expect(screen.getByLabelText('Item name')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText('Field name')).not.toHaveAttribute('aria-invalid');
      expect(screen.getByLabelText('Value')).toHaveAttribute('aria-invalid', 'true');
      expect(postPassword).not.toHaveBeenCalled();
    });

    it('removes an added field', async () => {
      const user = userEvent.setup();
      await renderForm();

      await user.click(screen.getByRole('button', { name: 'Add field' }));
      await user.click(screen.getByRole('button', { name: 'Remove field 2' }));

      expect(screen.queryByLabelText('Field name 2')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument();
    });

    it('keeps the form and shows an error when saving fails', async () => {
      const user = userEvent.setup();
      vi.spyOn(console, 'error').mockImplementation(() => {});
      postPassword.mockRejectedValue(new Error('boom'));
      await renderForm();

      await user.type(screen.getByLabelText('Item name'), 'Work VPN');
      await user.keyboard('{Enter}');

      expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save this item.");
      expect(screen.getByLabelText('Item name')).toHaveValue('Work VPN');
      expect(screen.getByRole('button', { name: 'Save item' })).toBeEnabled();
      expect(navigate).not.toHaveBeenCalled();
    });

    it('returns to the vault on cancel', async () => {
      const user = userEvent.setup();
      await renderForm();

      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(navigate).toHaveBeenCalledWith('/vault');
      expect(postPassword).not.toHaveBeenCalled();
    });
  });
});
