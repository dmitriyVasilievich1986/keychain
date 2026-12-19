/**
 * This file contains the VaultItem component.
 * It is used to render the details of one vault item: its heading and its credential fields.
 */

import { useNavigate } from 'react-router';

import lockIcon from '@assets/vault/lock-tip.svg';
import pencilIcon from '@assets/vault/pencil.svg';
import shieldIcon from '@assets/vault/shield-emblem.svg';
import { ItemIcon } from '@components/itemIcon';
import { getCurrentValue } from '@pages/password/passwordCard/fields';

import { CredentialRow } from './CredentialRow';

import type { Password } from '@store/passwords';

/**
 * Details of one vault item.
 *
 * Shows the item's emblem and name, an "Edit item" button (opening the existing password page
 * until the new edit screen is built), and a card listing its active fields in position order.
 * Each field's value is hidden until shown and can be copied without showing it.
 *
 * The heading, card and tip fade in with a short rise when the item opens; the parent remounts this
 * component per item so the animation replays when switching items.
 *
 * @param props - Component props.
 * @param props.password - The item to show.
 * @param props.visibleFields - Positions of the fields whose values are shown.
 * @param props.onFieldVisibilityChange - Called when a field's value is shown or hidden.
 * @returns The item details.
 */
export function VaultItem(props: {
  password: Password;
  visibleFields: ReadonlySet<number>;
  onFieldVisibilityChange: (position: number, visible: boolean) => void;
}) {
  const { password } = props;
  const navigate = useNavigate();

  const fields = password.fields
    .filter((field) => field.deletedAt === null)
    .sort((a, b) => a.position - b.position);

  return (
    <div className="flex flex-col gap-7">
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
            Vault item
          </span>
          <h1 className="m-0 truncate text-4xl leading-[43px] font-bold tracking-[-1.35px] text-ink">
            {password.name}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate(`/password/${password.id}`)}
          className="flex shrink-0 cursor-pointer items-center gap-[7px] rounded-[9px] border border-accent-border bg-white px-3.5 py-2.5 font-sans text-[13px] leading-[18px] font-semibold text-accent hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <img src={pencilIcon} alt="" width={16} height={16} />
          Edit item
        </button>
      </div>

      <section
        aria-labelledby="credentials-heading"
        className="flex animate-rise-in flex-col overflow-hidden rounded-2xl border border-line bg-white [--rise-y:9px] [animation-delay:55ms] [animation-duration:280ms] motion-reduce:animate-none"
      >
        <div className="flex flex-col gap-1 px-6 py-[19px]">
          <h2
            id="credentials-heading"
            className="m-0 text-[19px] leading-[25px] font-bold tracking-[-0.3px] text-ink"
          >
            Credentials
          </h2>
          <span className="text-[13px] leading-[19px] text-ink-muted">
            {fields.length} saved {fields.length === 1 ? 'field' : 'fields'}
          </span>
        </div>
        {fields.map((field) => (
          <CredentialRow
            key={field.position}
            name={field.name}
            value={getCurrentValue(field)}
            visible={props.visibleFields.has(field.position)}
            onVisibilityChange={(visible) => props.onFieldVisibilityChange(field.position, visible)}
          />
        ))}
      </section>

      <p className="m-0 flex animate-rise-in items-center gap-[9px] pl-0.5 text-[13px] leading-5 text-ink-muted [--rise-opacity:0.78] [--rise-y:4px] [animation-delay:135ms] [animation-duration:230ms] motion-reduce:animate-none">
        <img src={lockIcon} alt="" width={16} height={16} />
        You can copy a value without showing it on screen.
      </p>
    </div>
  );
}
