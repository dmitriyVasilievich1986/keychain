/**
 * This file contains the VaultSidebar component.
 * It is used to render the vault's dark sidebar: brand, new item, search, item list and account.
 */

import classnames from 'classnames';
import Cookies from 'js-cookie';
import { useId, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';

import lockIcon from '@assets/lock.svg';
import chevronIcon from '@assets/vault/chevron-right.svg';
import plusIcon from '@assets/vault/plus.svg';
import searchIcon from '@assets/vault/search.svg';
import signOutIcon from '@assets/vault/sign-out.svg';
import userIcon from '@assets/vault/user.svg';
import { ItemIcon } from '@components/itemIcon';

import type { PasswordSimple } from '@store/passwords';
import type { User } from '@store/user';

/**
 * Dark sidebar of the vault page.
 *
 * Lists the user's items, filtered by the search box, with the selected one highlighted. Each item
 * links to `/vault/:id`. "New item" opens the new item form at `/vault/new`.
 * The signed-in user is shown at the bottom, with a sign-out button that erases the `accessToken`
 * cookie and goes to the login page (which clears the stores), with a `redirectTo` back to the
 * current page.
 *
 * @param props - Component props.
 * @param props.items - All of the user's items.
 * @param props.selectedId - Id of the item being viewed, if any.
 * @param props.user - The signed-in user, or `null` while it loads.
 * @returns The sidebar.
 */
export function VaultSidebar(props: {
  items: PasswordSimple[];
  selectedId?: string;
  user: User | null;
}) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const searchId = useId();

  // Erase the token and go to the login page (which clears the stores when it opens), with a
  // `redirectTo` so signing in again returns to this page.
  const handleSignOut = () => {
    const redirectTo = encodeURIComponent(`${location.pathname}${location.search}`);
    Cookies.remove('accessToken');
    navigate(`/login?redirectTo=${redirectTo}`, { replace: true });
  };

  const normalizedQuery = query.trim().toLowerCase();
  const visibleItems = normalizedQuery
    ? props.items.filter((item) => item.name.toLowerCase().includes(normalizedQuery))
    : props.items;

  return (
    <aside className="flex h-full w-73 shrink-0 flex-col justify-between gap-6 bg-night px-5 pt-8 pb-[22px]">
      <div className="flex min-h-0 flex-col gap-[31px]">
        <div className="flex items-center gap-[11px] pl-1.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-lilac">
            <img src={lockIcon} alt="" width={22} height={22} />
          </span>
          <span className="text-[23px] leading-7 font-bold tracking-[-0.65px] text-white">
            Keychain
          </span>
        </div>

        <div className="flex flex-col gap-[13px]">
          <h2 className="m-0 pl-1.5 text-[17px] leading-6 font-semibold text-on-night">My vault</h2>
          <button
            type="button"
            onClick={() => navigate('/vault/new')}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[9px] border-0 bg-lilac px-3 py-[11px] font-sans text-sm leading-5 font-semibold text-on-lilac hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lilac"
          >
            <img src={plusIcon} alt="" width={18} height={18} />
            New item
          </button>
          <div className="flex items-center gap-2 rounded-[9px] border border-night-border bg-night-raised px-[11px] py-2.5 focus-within:border-lilac">
            <img src={searchIcon} alt="" width={18} height={18} />
            <label htmlFor={searchId} className="sr-only">
              Search items
            </label>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search items"
              className="h-5 min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 font-sans [&::-webkit-search-cancel-button]:appearance-none text-[13px] leading-5 text-white outline-none placeholder:text-on-night-placeholder"
            />
          </div>
        </div>

        <nav aria-label="Vault items" className="flex min-h-0 flex-col gap-[5px]">
          <div className="flex items-center justify-between px-2 pb-1.5 leading-[17px] text-on-night-muted">
            <span className="text-[11px] font-semibold tracking-[1.1px] uppercase">All items</span>
            <span className="text-xs font-medium">{visibleItems.length}</span>
          </div>
          <ul className="m-0 flex min-h-0 list-none flex-col gap-[5px] overflow-y-auto p-0">
            {visibleItems.map((item) => {
              const selected = item.id === props.selectedId;
              return (
                <li key={item.id}>
                  <NavLink
                    to={`/vault/${item.id}`}
                    aria-current={selected ? 'page' : undefined}
                    className={classnames(
                      'flex items-center gap-[11px] rounded-[10px] border p-2 no-underline focus-visible:outline-2 focus-visible:outline-lilac',
                      selected
                        ? 'border-night-selected-border bg-night-selected'
                        : 'border-transparent hover:bg-night-raised'
                    )}
                  >
                    <span
                      className={classnames(
                        'flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px]',
                        selected ? 'bg-lilac' : 'bg-night-tile'
                      )}
                    >
                      <ItemIcon
                        name={item.name}
                        imageUrl={item.imageUrl}
                        size={18}
                        className={classnames(
                          'text-sm',
                          selected ? 'text-on-lilac' : 'text-on-night-icon'
                        )}
                      />
                    </span>
                    <span
                      className={classnames(
                        'min-w-0 flex-1 truncate text-sm leading-5',
                        selected ? 'font-semibold text-white' : 'font-medium text-on-night-item'
                      )}
                    >
                      {item.name}
                    </span>
                    {selected && <img src={chevronIcon} alt="" width={16} height={16} />}
                  </NavLink>
                </li>
              );
            })}
          </ul>
          {visibleItems.length === 0 && (
            <p className="m-0 px-2 text-[13px] leading-5 text-on-night-muted">
              {normalizedQuery ? 'No items match your search.' : 'No items yet.'}
            </p>
          )}
        </nav>
      </div>

      <div className="flex shrink-0 flex-col gap-[15px]">
        <div className="h-px w-full bg-night-divider" />
        <div className="flex items-center gap-2.5 pl-1.5">
          <span className="flex size-9 items-center justify-center rounded-[10px] bg-night-user">
            <img src={userIcon} alt="" width={18} height={18} />
          </span>
          {props.user && (
            <div className="flex min-w-0 flex-col gap-px">
              <span className="truncate text-sm leading-[19px] font-semibold text-white">
                {props.user.name}
              </span>
              <span className="text-xs leading-4 text-on-night-muted">Signed in</span>
            </div>
          )}
          <button
            type="button"
            aria-label="Sign out"
            title="Sign out"
            onClick={handleSignOut}
            className="ml-auto flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent p-0 hover:bg-night-raised focus-visible:outline-2 focus-visible:outline-lilac"
          >
            <img src={signOutIcon} alt="" width={18} height={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
