/**
 * This file contains the VaultItem component.
 * It is used to render the details of one vault item: its heading and its credential fields.
 */

import { useNavigate } from 'react-router';

import lockIcon from '@assets/vault/lock-tip.svg';
import pencilIcon from '@assets/vault/pencil.svg';
import { getCurrentValue } from '@pages/password/passwordCard/fields';

import { CredentialRow } from './CredentialRow';
import { ItemHeading } from './ItemHeading';

import type { Password } from '@store/passwords';

/**
 * Details of one vault item.
 *
 * Shows the item's heading with an "Edit item" button (opening the edit screen), and a card listing
 * its active fields in position order.
 * Each field's value is hidden until shown and can be copied without showing it.
 *
 * The heading, card and tip fade in with a short rise when the item opens; the parent remounts this
 * component per item so the animation replays when switching items.
 *
 * @param props - Component props.
 * @param props.password - The item to show.
 * @param props.visibleFields - Keys of the fields whose values are shown (their positions).
 * @param props.onFieldVisibilityChange - Called when a field's value is shown or hidden.
 * @returns The item details.
 */
export function VaultItem(props: {
  password: Password;
  visibleFields: ReadonlySet<string>;
  onFieldVisibilityChange: (key: string, visible: boolean) => void;
}) {
  const { password } = props;
  const navigate = useNavigate();

  const fields = password.fields
    .filter((field) => field.deletedAt === null)
    .sort((a, b) => a.position - b.position);

  return (
    <div className="flex flex-col gap-7">
      <ItemHeading
        password={password}
        label="Vault item"
        action={
          <button
            type="button"
            onClick={() => navigate(`/vault/${password.id}/edit`)}
            className="flex shrink-0 cursor-pointer items-center gap-[7px] rounded-[9px] border border-accent-border bg-white px-3.5 py-2.5 font-sans text-[13px] leading-[18px] font-semibold text-accent hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <img src={pencilIcon} alt="" width={16} height={16} />
            Edit item
          </button>
        }
      />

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
            visible={props.visibleFields.has(String(field.position))}
            onVisibilityChange={(visible) =>
              props.onFieldVisibilityChange(String(field.position), visible)
            }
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
