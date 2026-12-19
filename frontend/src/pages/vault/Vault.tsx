/**
 * This file contains the Vault component.
 * It is used to render the vault page: the item sidebar and the selected item's details.
 */

import Cookies from 'js-cookie';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router';

import chevronIcon from '@assets/vault/breadcrumb-chevron.svg';
import lockIcon from '@assets/vault/lock-badge.svg';
import vaultIcon from '@assets/vault/vault.svg';
import { usePasswordsStore } from '@store/passwords';
import { useUserStore } from '@store/user';
import { usePasswordAPIClient } from '@utils/apiClient/password';
import { useUserAPIClient } from '@utils/apiClient/user';

import { VaultItem } from './VaultItem';
import { VaultItemEditor } from './VaultItemEditor';
import { VaultNewItem } from './VaultNewItem';
import { VaultSidebar } from './VaultSidebar';

/**
 * Vault page, built from the "Keychain · Vault", "Keychain · Edit item" and "Keychain · New Item"
 * Figma designs.
 *
 * Loads the user's items (and the signed-in user, for the sidebar) on mount, and the full item for
 * the `:passwordId` route param when it changes. In `view` mode it shows the item's credentials; in
 * `edit` mode (`/vault/:passwordId/edit`) it shows the field editor; in `create` mode (`/vault/new`)
 * it shows the form for a new item. Values start hidden; the
 * toolbar shows a "Values hidden" badge while none of the item's values are on screen. Switching
 * items or modes hides all values again.
 *
 * @param props - Component props.
 * @param props.mode - Whether to show the item (`view`, the default), edit it (`edit`) or add a
 * new item (`create`).
 * @returns The vault page.
 */
export function Vault(props: { mode?: 'view' | 'edit' | 'create' }) {
  const mode = props.mode ?? 'view';
  const { passwordId } = useParams();
  const { passwords, setPasswords, currentPassword, setCurrentPassword } = usePasswordsStore();
  const { user, setUser } = useUserStore();
  const { getPasswords, getPassword } = usePasswordAPIClient();
  const { getUser } = useUserAPIClient();

  const [loadError, setLoadError] = useState('');
  const [visibleFields, setVisibleFields] = useState<ReadonlySet<string>>(new Set());

  // Load the item list once; the store keeps it across pages.
  useEffect(() => {
    if (passwords.length > 0) return;
    getPasswords()
      .then((response) => setPasswords(response.data))
      .catch((error) => console.error(error));
  }, []);

  // The old navbar loads the user; this page has no navbar, so it loads the user itself.
  useEffect(() => {
    if (user !== null || !Cookies.get('accessToken')) return;
    getUser()
      .then((response) => setUser(response))
      .catch((error) => console.error(error));
  }, [user]);

  // Hide all values when switching items or between viewing and editing.
  useEffect(() => {
    setVisibleFields(new Set());
  }, [passwordId, mode]);

  // Load the selected item when the route changes.
  useEffect(() => {
    setLoadError('');
    if (!passwordId) {
      setCurrentPassword(null);
      return;
    }
    if (currentPassword?.id === passwordId) return;
    getPassword(passwordId)
      .then((response) => setCurrentPassword(response))
      .catch((error) => {
        console.error(error);
        setLoadError("Couldn't load this item. Try again later.");
      });
  }, [passwordId]);

  const handleFieldVisibilityChange = (key: string, visible: boolean) => {
    setVisibleFields((current) => {
      if (current.has(key) === visible) return current;
      const next = new Set(current);
      if (visible) next.add(key);
      else next.delete(key);
      return next;
    });
  };

  const item = currentPassword && currentPassword.id === passwordId ? currentPassword : null;

  return (
    <div className="box-border flex h-screen overflow-hidden bg-canvas font-sans **:box-border">
      <VaultSidebar items={passwords} selectedId={passwordId} user={user} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-[71px] shrink-0 items-start justify-between border-b border-line px-12 py-[21px]">
          <nav aria-label="Breadcrumb" className="flex items-center gap-[9px]">
            <img src={vaultIcon} alt="" width={17} height={17} />
            <span className="text-[13px] leading-5 font-medium text-ink-muted">My vault</span>
            {mode === 'create' && (
              <>
                <img src={chevronIcon} alt="" width={12} height={12} />
                <span aria-current="page" className="text-[13px] leading-5 font-semibold text-ink">
                  New Item
                </span>
              </>
            )}
            {item && (
              <>
                <img src={chevronIcon} alt="" width={12} height={12} />
                <span aria-current="page" className="text-[13px] leading-5 font-semibold text-ink">
                  {item.name}
                </span>
              </>
            )}
          </nav>
          {item && visibleFields.size === 0 && (
            <span className="flex items-center gap-1.5 rounded-[7px] bg-accent-soft px-[9px] py-[5px] text-xs leading-[18px] font-semibold text-accent">
              <img src={lockIcon} alt="" width={14} height={14} />
              Values hidden
            </span>
          )}
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto px-12 py-11">
          {mode === 'create' ? (
            <VaultNewItem />
          ) : item && mode === 'edit' ? (
            <VaultItemEditor
              key={`${item.id}-${item.updatedAt}`}
              password={item}
              visibleFields={visibleFields}
              onFieldVisibilityChange={handleFieldVisibilityChange}
            />
          ) : item ? (
            <VaultItem
              key={item.id}
              password={item}
              visibleFields={visibleFields}
              onFieldVisibilityChange={handleFieldVisibilityChange}
            />
          ) : loadError ? (
            <p role="alert" className="m-0 text-sm leading-5 text-danger">
              {loadError}
            </p>
          ) : (
            !passwordId && (
              <p className="m-0 text-sm leading-5 text-ink-muted">
                Select an item from the list to see its credentials.
              </p>
            )
          )}
        </main>
      </div>
    </div>
  );
}
