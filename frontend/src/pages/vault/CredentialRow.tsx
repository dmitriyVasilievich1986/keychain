/**
 * This file contains the CredentialRow component.
 * It is used to render one field of a vault item with show and copy actions.
 */

import { useEffect, useState } from 'react';

import eyeIcon from '@assets/eye.svg';
import copyIcon from '@assets/vault/copy.svg';

/** How long the copy result ("Copied" / "Copy failed") stays on the copy button, in milliseconds. */
const COPY_STATUS_RESET_MS = 1500;

/** Labels of the copy button for each copy status. */
const COPY_LABELS = { idle: 'Copy', copied: 'Copied', failed: 'Copy failed' } as const;

/** Longest run of dots shown for a hidden value, so long secrets don't overflow the row. */
const MAX_MASK_LENGTH = 16;

/**
 * One field of a vault item: its name, its value (masked until shown), and Show / Copy actions.
 *
 * Copy works without showing the value. Showing a value is reported through `onVisibilityChange`
 * so the page can tell whether any value is on screen.
 *
 * @param props - Component props.
 * @param props.name - The field's name.
 * @param props.value - The field's current value.
 * @param props.visible - Whether the value is shown.
 * @param props.onVisibilityChange - Called with the new visibility when Show / Hide is pressed.
 * @returns The credential row.
 */
export function CredentialRow(props: {
  name: string;
  value: string;
  visible: boolean;
  onVisibilityChange: (visible: boolean) => void;
}) {
  const [copyStatus, setCopyStatus] = useState<keyof typeof COPY_LABELS>('idle');

  useEffect(() => {
    if (copyStatus === 'idle') return;
    const timeout = setTimeout(() => setCopyStatus('idle'), COPY_STATUS_RESET_MS);
    return () => clearTimeout(timeout);
  }, [copyStatus]);

  const handleCopy = () => {
    navigator.clipboard
      .writeText(props.value)
      .then(() => setCopyStatus('copied'))
      .catch((error) => {
        console.error(error);
        setCopyStatus('failed');
      });
  };

  return (
    <div className="flex items-center gap-4 border-t border-line px-6 py-3.5">
      <span className="w-34 shrink-0 truncate text-sm leading-5 font-semibold text-ink">
        {props.name}
      </span>
      {props.visible ? (
        <span className="min-w-0 flex-1 truncate text-[15px] leading-[22px] font-medium text-secret">
          {props.value}
        </span>
      ) : (
        <span
          aria-label={`${props.name} hidden`}
          className="min-w-0 flex-1 truncate text-[15px] leading-[22px] font-medium tracking-[2.4px] text-secret"
        >
          {'•'.repeat(Math.min(Math.max(props.value.length, 1), MAX_MASK_LENGTH))}
        </span>
      )}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          aria-label={`${props.visible ? 'Hide' : 'Show'} ${props.name}`}
          aria-pressed={props.visible}
          onClick={() => props.onVisibilityChange(!props.visible)}
          className="flex cursor-pointer items-center gap-[7px] rounded-lg border-0 bg-transparent px-2.5 py-2 font-sans text-[13px] leading-[18px] font-semibold text-ink-muted hover:bg-canvas focus-visible:outline-2 focus-visible:outline-primary"
        >
          <img src={eyeIcon} alt="" width={16} height={16} />
          {props.visible ? 'Hide' : 'Show'}
        </button>
        <button
          type="button"
          aria-label={`Copy ${props.name}`}
          onClick={handleCopy}
          className="flex cursor-pointer items-center gap-[7px] rounded-lg border-0 bg-accent-subtle px-2.5 py-2 font-sans text-[13px] leading-[18px] font-semibold text-accent hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-primary"
        >
          <img src={copyIcon} alt="" width={16} height={16} />
          <span aria-live="polite">{COPY_LABELS[copyStatus]}</span>
        </button>
      </div>
    </div>
  );
}
