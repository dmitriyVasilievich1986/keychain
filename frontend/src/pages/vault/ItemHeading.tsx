/**
 * This file contains the ItemHeading component.
 * It is used to render the heading of a vault item: its emblem, a label and its name.
 */

import shieldIcon from '@assets/vault/shield-emblem.svg';
import { ItemIcon } from '@components/itemIcon';

import type { Password } from '@store/passwords';
import type { ReactNode } from 'react';

/**
 * Heading of a vault item, shared by the item view and the edit screen.
 *
 * Shows the item's logo in a large emblem (the design's shield when it has none), a small label
 * above the item's name, and an optional action on the right. Fades in with a short rise.
 *
 * @param props - Component props.
 * @param props.password - The item.
 * @param props.label - Small label above the name, such as "Vault item" or "Edit item".
 * @param props.action - Optional control shown on the right, such as an "Edit item" button.
 * @returns The item heading.
 */
export function ItemHeading(props: { password: Password; label: string; action?: ReactNode }) {
  const { password } = props;

  return (
    <div className="flex animate-rise-in items-center gap-[18px] [--rise-opacity:0.86] [--rise-y:6px] motion-reduce:animate-none">
      <span className="flex size-19 shrink-0 items-center justify-center overflow-hidden rounded-[20px] border border-emblem-border bg-emblem">
        {password.imageUrl ? (
          <ItemIcon
            name={password.name}
            imageUrl={password.imageUrl}
            size={36}
            className="text-3xl text-accent"
          />
        ) : (
          <img src={shieldIcon} alt="" width={36} height={36} />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[3px] font-bold">
        <span className="text-[11px] leading-4 tracking-[1.3px] text-accent uppercase">
          {props.label}
        </span>
        <h1 className="m-0 truncate text-4xl leading-[43px] font-bold tracking-[-1.35px] text-ink">
          {password.name}
        </h1>
      </div>
      {props.action}
    </div>
  );
}
