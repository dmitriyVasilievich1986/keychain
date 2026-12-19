/**
 * This file contains the FieldEditorRow component.
 * It is used to render one editable field of a vault item: name, value and row actions.
 */

import classnames from 'classnames';

import arrowDownDisabledIcon from '@assets/vault/arrow-down-disabled.svg';
import arrowDownIcon from '@assets/vault/arrow-down.svg';
import arrowUpDisabledIcon from '@assets/vault/arrow-up-disabled.svg';
import arrowUpIcon from '@assets/vault/arrow-up.svg';
import eyeIcon from '@assets/vault/eye-field.svg';
import trashIcon from '@assets/vault/trash.svg';

import type { Ref } from 'react';

/** Classes shared by the name and value boxes. */
const BOX_CLASSES =
  'flex h-10 items-center rounded-lg border bg-field focus-within:border-primary focus-within:outline-2 focus-within:outline-primary/25';

/** Classes shared by the 34px icon buttons (show, move, remove). */
const ICON_BUTTON_CLASSES =
  'flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent p-0 enabled:hover:bg-accent-soft disabled:cursor-default focus-visible:outline-2 focus-visible:outline-primary';

/**
 * One editable field: a name input, a value input (masked until shown) and Move up / Move down /
 * Remove buttons.
 *
 * Button labels use the field's name ("Move Password up"), or its number while it has none.
 *
 * @param props - Component props.
 * @param props.index - Zero-based place of the field among the shown fields.
 * @param props.name - The field's name as typed.
 * @param props.value - The field's value as typed.
 * @param props.visible - Whether the value is shown.
 * @param props.invalid - Whether to mark empty inputs as invalid.
 * @param props.nameRef - Ref to the name input, used to focus a newly added field.
 * @param props.onNameChange - Called with the new name while typing.
 * @param props.onValueChange - Called with the new value while typing.
 * @param props.onVisibilityChange - Called with the new visibility when Show / Hide is pressed.
 * @param props.onMoveUp - Moves the field up; omitted for the first field.
 * @param props.onMoveDown - Moves the field down; omitted for the last field.
 * @param props.onRemove - Removes the field.
 * @returns The field row.
 */
export function FieldEditorRow(props: {
  index: number;
  name: string;
  value: string;
  visible: boolean;
  invalid: boolean;
  nameRef?: Ref<HTMLInputElement>;
  onNameChange: (name: string) => void;
  onValueChange: (value: string) => void;
  onVisibilityChange: (visible: boolean) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onRemove: () => void;
}) {
  const number = props.index + 1;
  const label = props.name.trim() || `field ${number}`;
  const nameInvalid = props.invalid && props.name.trim().length === 0;
  const valueInvalid = props.invalid && props.value.length === 0;

  return (
    <div className="flex items-center gap-3">
      <div
        className={classnames(
          BOX_CLASSES,
          'w-[170px] shrink-0 px-[11px]',
          nameInvalid ? 'border-danger' : 'border-line'
        )}
      >
        <input
          ref={props.nameRef}
          type="text"
          aria-label={`Field ${number} name`}
          aria-invalid={nameInvalid || undefined}
          value={props.name}
          onChange={(event) => props.onNameChange(event.target.value)}
          placeholder="Field name"
          className="w-full min-w-0 border-0 bg-transparent p-0 font-sans text-sm leading-5 font-medium text-ink outline-none placeholder:text-ink-muted"
        />
      </div>

      <div
        className={classnames(
          BOX_CLASSES,
          'min-w-0 flex-1 gap-2 pr-0.5 pl-2.5',
          valueInvalid ? 'border-danger' : 'border-line'
        )}
      >
        <input
          type={props.visible ? 'text' : 'password'}
          aria-label={`Field ${number} value`}
          aria-invalid={valueInvalid || undefined}
          autoComplete="off"
          value={props.value}
          onChange={(event) => props.onValueChange(event.target.value)}
          placeholder="Value"
          className={classnames(
            'w-full min-w-0 flex-1 border-0 bg-transparent p-0 font-sans text-sm leading-5 font-medium text-ink outline-none placeholder:tracking-normal placeholder:text-ink-muted',
            !props.visible && 'tracking-[2.1px]'
          )}
        />
        <button
          type="button"
          aria-label={`${props.visible ? 'Hide' : 'Show'} ${label}`}
          aria-pressed={props.visible}
          onClick={() => props.onVisibilityChange(!props.visible)}
          className={classnames(ICON_BUTTON_CLASSES, props.visible && 'bg-accent-soft')}
        >
          <img src={eyeIcon} alt="" width={17} height={17} />
        </button>
      </div>

      <div className="flex w-[110px] shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label={`Move ${label} up`}
          disabled={!props.onMoveUp}
          onClick={props.onMoveUp}
          className={ICON_BUTTON_CLASSES}
        >
          <img
            src={props.onMoveUp ? arrowUpIcon : arrowUpDisabledIcon}
            alt=""
            width={17}
            height={17}
          />
        </button>
        <button
          type="button"
          aria-label={`Move ${label} down`}
          disabled={!props.onMoveDown}
          onClick={props.onMoveDown}
          className={ICON_BUTTON_CLASSES}
        >
          <img
            src={props.onMoveDown ? arrowDownIcon : arrowDownDisabledIcon}
            alt=""
            width={17}
            height={17}
          />
        </button>
        <button
          type="button"
          aria-label={`Remove ${label}`}
          onClick={props.onRemove}
          className={ICON_BUTTON_CLASSES}
        >
          <img src={trashIcon} alt="" width={17} height={17} />
        </button>
      </div>
    </div>
  );
}
