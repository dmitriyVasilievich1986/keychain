/**
 * This file contains the VaultItemEditor component.
 * It is used to render the edit screen of one vault item: rename, reorder, add or remove fields.
 */

import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import plusIcon from '@assets/vault/plus-accent.svg';
import { ItemIcon } from '@components/itemIcon';
import { usePasswordsStore, type Password } from '@store/passwords';
import { usePasswordAPIClient } from '@utils/apiClient/password';

import { FieldEditorRow } from './FieldEditorRow';
import {
  createDrafts,
  deleteDraft,
  isDraftChanged,
  isDraftValid,
  isOrderChanged,
  moveDraft,
  toFieldRequests,
  type FieldDraft,
} from './fields';
import { ItemHeading } from './ItemHeading';

/** Classes shared by the Cancel and Save changes buttons. */
const ACTION_BUTTON_CLASSES =
  'cursor-pointer rounded-[9px] px-3.5 py-2.5 font-sans text-[13px] leading-5 font-semibold disabled:cursor-default disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/**
 * Edit screen of a vault item, built from the "Keychain · Edit item" Figma design.
 *
 * Every edit (the icon URL, renames, new values, new fields, removals, moves) stays local until
 * "Save changes" sends them in one `PATCH /api/v1/password/{id}`, with only the parts that changed: a
 * changed value is added to the field's history, and a removed field is only marked as deleted so
 * it keeps its history. Removed fields leave the list straight away. The icon is previewed while its
 * URL is filled in; clearing it removes the icon. "Cancel" drops the edits and returns to the item.
 *
 * @param props - Component props.
 * @param props.password - The saved item being edited.
 * @param props.visibleFields - Keys of the fields whose values are shown.
 * @param props.onFieldVisibilityChange - Called when a field's value is shown or hidden.
 * @returns The edit screen.
 */
export function VaultItemEditor(props: {
  password: Password;
  visibleFields: ReadonlySet<string>;
  onFieldVisibilityChange: (key: string, visible: boolean) => void;
}) {
  const { password } = props;
  const navigate = useNavigate();
  const { updatePassword } = usePasswordsStore();
  const { patchPassword } = usePasswordAPIClient();

  const [drafts, setDrafts] = useState<FieldDraft[]>(() => createDrafts(password.fields));
  const [newFieldCount, setNewFieldCount] = useState(0);
  const [showErrors, setShowErrors] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [iconUrl, setIconUrl] = useState(password.imageUrl ?? '');
  const newNameRef = useRef<HTMLInputElement>(null);
  const iconUrlId = useId();

  const activeDrafts = drafts.filter((draft) => !draft.deleted);
  const itemUrl = `/vault/${password.id}`;

  // Move focus to the name of a field that was just added.
  useEffect(() => {
    if (focusKey === null) return;
    newNameRef.current?.focus();
    setFocusKey(null);
  }, [focusKey]);

  const updateDraft = (key: string, change: Partial<Pick<FieldDraft, 'name' | 'value'>>) => {
    setDrafts((current) =>
      current.map((draft) => (draft.key === key ? { ...draft, ...change } : draft))
    );
  };

  /** Marks a saved field as deleted (it disappears from the list); a new field is dropped. */
  const handleRemove = (key: string) => {
    setDrafts((current) =>
      current.flatMap((draft) => {
        if (draft.key !== key) return [draft];
        const deleted = deleteDraft(draft);
        return deleted ? [deleted] : [];
      })
    );
    props.onFieldVisibilityChange(key, false);
  };

  const handleMove = (key: string, direction: -1 | 1) => {
    setDrafts((current) => moveDraft(current, key, direction));
  };

  /** Appends an empty field and focuses its name. */
  const handleAdd = () => {
    const key = `new-${newFieldCount}`;
    setDrafts((current) => [...current, { key, name: '', value: '', deleted: false, field: null }]);
    setNewFieldCount((count) => count + 1);
    setFocusKey(key);
  };

  /**
   * Saves all edits in one request and returns to the item, sending the icon and the fields only
   * when they changed. Every field needs a name and a value; with nothing changed it just returns
   * to the item.
   */
  const handleSave = () => {
    if (saving) return;
    const trimmed = drafts.map((draft) =>
      draft.deleted ? draft : { ...draft, name: draft.name.trim() }
    );
    if (!trimmed.every(isDraftValid)) {
      setShowErrors(true);
      setSaveError('');
      return;
    }
    setShowErrors(false);
    const imageUrl = iconUrl.trim() || null;
    const iconChanged = imageUrl !== password.imageUrl;
    const fieldsChanged = trimmed.some(isDraftChanged) || isOrderChanged(trimmed);
    if (!iconChanged && !fieldsChanged) {
      navigate(itemUrl);
      return;
    }
    setSaving(true);
    setSaveError('');
    patchPassword(password.id, {
      ...(iconChanged && { imageUrl }),
      ...(fieldsChanged && { fields: toFieldRequests(trimmed) }),
    })
      .then((response) => {
        updatePassword(response);
        navigate(itemUrl);
      })
      .catch((error) => {
        console.error(error);
        setSaveError("Couldn't save your changes. Try again.");
        setSaving(false);
      });
  };

  return (
    <div className="flex flex-col gap-6">
      <ItemHeading password={password} label="Edit item" />

      <section
        aria-label="Icon"
        className="flex animate-rise-in items-end gap-3 rounded-2xl border border-line bg-white px-6 py-[19px] [--rise-y:9px] [animation-delay:55ms] [animation-duration:280ms] motion-reduce:animate-none"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
          <label htmlFor={iconUrlId} className="text-[13px] leading-[19px] font-semibold text-ink">
            Icon URL
          </label>
          <input
            id={iconUrlId}
            type="url"
            inputMode="url"
            autoComplete="off"
            value={iconUrl}
            onChange={(event) => setIconUrl(event.target.value)}
            placeholder="https://example.com/logo.png"
            className="h-10 w-full min-w-0 rounded-lg border border-line bg-field px-[11px] font-sans text-sm leading-5 font-medium text-ink outline-none placeholder:font-normal placeholder:text-ink-muted focus:border-primary focus:outline-2 focus:outline-primary/25"
          />
        </div>
        {iconUrl.trim() && (
          <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-emblem-border bg-emblem">
            <ItemIcon
              name={password.name}
              imageUrl={iconUrl.trim()}
              size={24}
              className="text-base text-accent"
            />
          </span>
        )}
      </section>

      <section
        aria-labelledby="manage-fields-heading"
        className="flex animate-rise-in flex-col gap-3 rounded-2xl border border-line bg-white px-6 py-[19px] [--rise-y:9px] [animation-delay:90ms] [animation-duration:280ms] motion-reduce:animate-none"
      >
        <div className="flex flex-col gap-[3px]">
          <h2
            id="manage-fields-heading"
            className="m-0 text-[19px] leading-[25px] font-bold text-ink"
          >
            Manage fields
          </h2>
          <p className="m-0 text-[13px] leading-[19px] text-ink-muted">
            Rename, reorder, or remove the fields in this item.
          </p>
        </div>

        <div className="flex flex-col gap-[9px]">
          {activeDrafts.length > 0 ? (
            <div
              aria-hidden="true"
              className="flex items-center gap-3 text-xs leading-[18px] font-semibold text-ink-muted"
            >
              <span className="w-[170px] shrink-0">Field name</span>
              <span className="min-w-0 flex-1">Value</span>
              <span className="w-[110px] shrink-0">Row actions</span>
            </div>
          ) : (
            <p className="m-0 text-[13px] leading-5 text-ink-muted">
              This item has no fields. Add one below.
            </p>
          )}
          {activeDrafts.map((draft, index) => (
            <FieldEditorRow
              key={draft.key}
              index={index}
              name={draft.name}
              value={draft.value}
              visible={props.visibleFields.has(draft.key)}
              invalid={showErrors}
              nameRef={draft.key === focusKey ? newNameRef : undefined}
              onNameChange={(name) => updateDraft(draft.key, { name })}
              onValueChange={(value) => updateDraft(draft.key, { value })}
              onVisibilityChange={(visible) => props.onFieldVisibilityChange(draft.key, visible)}
              onMoveUp={index > 0 ? () => handleMove(draft.key, -1) : undefined}
              onMoveDown={
                index < activeDrafts.length - 1 ? () => handleMove(draft.key, 1) : undefined
              }
              onRemove={() => handleRemove(draft.key)}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="flex cursor-pointer items-center gap-[7px] self-start rounded-lg border-0 bg-transparent px-1 py-2.5 font-sans text-[13px] leading-5 font-semibold text-accent hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-primary"
        >
          <img src={plusIcon} alt="" width={18} height={18} />
          Add field
        </button>
      </section>

      <div className="flex animate-rise-in items-center justify-end gap-2.5 [--rise-opacity:0.82] [--rise-y:5px] [animation-delay:150ms] [animation-duration:260ms] motion-reduce:animate-none">
        {(showErrors || saveError) && (
          <p role="alert" className="m-0 mr-auto text-[13px] leading-5 text-danger">
            {saveError || 'Every field needs a name and a value.'}
          </p>
        )}
        <button
          type="button"
          disabled={saving}
          onClick={() => navigate(itemUrl)}
          className={`${ACTION_BUTTON_CLASSES} border border-accent-border bg-white text-accent enabled:hover:bg-accent-soft`}
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className={`${ACTION_BUTTON_CLASSES} border-0 bg-primary text-white enabled:hover:bg-primary-hover`}
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  );
}
