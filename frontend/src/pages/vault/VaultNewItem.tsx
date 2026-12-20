/**
 * This file contains the VaultNewItem component.
 * It is used to render the form for adding a new item to the vault.
 */

import classnames from 'classnames';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import plusIcon from '@assets/vault/plus-accent.svg';
import plusEmblemIcon from '@assets/vault/plus-emblem.svg';
import trashIcon from '@assets/vault/trash.svg';
import { ItemIcon } from '@components/itemIcon';
import { usePasswordsStore } from '@store/passwords';
import { usePasswordAPIClient } from '@utils/apiClient/password';

import { toFieldRequests, type FieldDraft } from './fields';

/** One credential row of the form. */
type FieldRow = { key: string; name: string; value: string };

/** Classes of the form's text inputs. */
const INPUT_CLASSES =
  'h-11 w-full min-w-0 rounded-lg border bg-field px-3 font-sans text-sm leading-5 text-ink outline-none placeholder:text-ink-muted focus:border-primary focus:outline-2 focus:outline-primary/25';

/** Classes of the small labels above the inputs. */
const LABEL_CLASSES = 'text-[13px] leading-[19px] font-semibold text-ink';

/** Classes shared by the Cancel and Save item buttons. */
const ACTION_BUTTON_CLASSES =
  'cursor-pointer rounded-[9px] px-3.5 py-2.5 font-sans text-[13px] leading-5 font-semibold disabled:cursor-default disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/** Whether a row was left completely empty, so it is skipped on save. */
function isBlank(row: FieldRow): boolean {
  return row.name.trim() === '' && row.value === '';
}

/**
 * Form for adding a new item to the vault, built from the "Keychain · New Item" Figma design.
 *
 * Asks for the item's name, an optional icon URL (previewed while it is filled in) and any number of
 * credentials (field name and value). The item needs a name; each credential needs both a name and
 * a value, and rows left completely empty are skipped.
 * "Save item" creates the item with its fields in one `POST /api/v1/password`, adds it to the list
 * and opens it. "Cancel" returns to the vault.
 *
 * @returns The new item form.
 */
export function VaultNewItem() {
  const navigate = useNavigate();
  const { addPassword, setCurrentPassword } = usePasswordsStore();
  const { postPassword } = usePasswordAPIClient();
  const nameId = useId();
  const iconUrlId = useId();

  const [name, setName] = useState('');
  const [iconUrl, setIconUrl] = useState('');
  const [rows, setRows] = useState<FieldRow[]>([{ key: 'row-0', name: '', value: '' }]);
  const [rowCount, setRowCount] = useState(1);
  const [showErrors, setShowErrors] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const focusRef = useRef<HTMLInputElement>(null);

  // Move focus to the name of a row that was just added.
  useEffect(() => {
    if (focusKey === null) return;
    focusRef.current?.focus();
    setFocusKey(null);
  }, [focusKey]);

  const nameInvalid = showErrors && name.trim() === '';
  const isRowInvalid = (row: FieldRow) =>
    showErrors && !isBlank(row) && (row.name.trim() === '' || row.value === '');

  const updateRow = (key: string, change: Partial<Omit<FieldRow, 'key'>>) => {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)));
  };

  const handleAddRow = () => {
    const key = `row-${rowCount}`;
    setRows((current) => [...current, { key, name: '', value: '' }]);
    setRowCount((count) => count + 1);
    setFocusKey(key);
  };

  const handleRemoveRow = (key: string) => {
    setRows((current) => current.filter((row) => row.key !== key));
  };

  /** Creates the item with its filled-in fields, then opens it. */
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const filled = rows.filter((row) => !isBlank(row));
    const valid =
      name.trim() !== '' && filled.every((row) => row.name.trim() !== '' && row.value !== '');
    if (!valid) {
      setShowErrors(true);
      setSaveError('');
      return;
    }
    setShowErrors(false);
    setSaving(true);
    setSaveError('');
    const drafts: FieldDraft[] = filled.map((row) => ({
      key: row.key,
      name: row.name.trim(),
      value: row.value,
      deleted: false,
      field: null,
    }));
    postPassword({
      name: name.trim(),
      imageUrl: iconUrl.trim() || null,
      fields: toFieldRequests(drafts),
    })
      .then((response) => {
        addPassword(response);
        setCurrentPassword(response);
        navigate(`/vault/${response.id}`);
      })
      .catch((error) => {
        console.error(error);
        setSaveError("Couldn't save this item. Try again.");
        setSaving(false);
      });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="flex items-center gap-[18px]">
        <span className="flex size-19 shrink-0 items-center justify-center rounded-[20px] border border-emblem-border bg-emblem">
          <img src={plusEmblemIcon} alt="" width={32.4} height={32.4} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="m-0 text-4xl leading-[43px] font-bold tracking-[-1.35px] text-ink">
            New Item
          </h1>
          <p className="m-0 text-sm leading-5 text-ink-muted">Add a credential to your vault.</p>
        </div>
      </div>

      <div className="flex flex-col gap-[22px] rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-col gap-[7px]">
          <label htmlFor={nameId} className={LABEL_CLASSES}>
            Item name
          </label>
          <input
            id={nameId}
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. VPN credentials"
            aria-invalid={nameInvalid || undefined}
            className={classnames(
              INPUT_CLASSES,
              nameInvalid ? 'border-danger' : 'border-field-border'
            )}
          />
        </div>

        <div className="flex items-end gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
            <label htmlFor={iconUrlId} className={LABEL_CLASSES}>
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
              className={classnames(INPUT_CLASSES, 'border-field-border')}
            />
          </div>
          {iconUrl.trim() && (
            <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-emblem-border bg-emblem">
              <ItemIcon
                name={name}
                imageUrl={iconUrl.trim()}
                size={26}
                className="text-base text-accent"
              />
            </span>
          )}
        </div>

        <hr className="m-0 h-px border-0 bg-line" />

        <section aria-labelledby="new-credentials-heading" className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <h2
              id="new-credentials-heading"
              className="m-0 text-[19px] leading-[25px] font-bold tracking-[-0.3px] text-ink"
            >
              Credentials
            </h2>
            <p className="m-0 text-[13px] leading-[19px] text-ink-muted">
              Add a password, username, or other detail you want to save.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {rows.map((row, index) => {
              const invalid = isRowInvalid(row);
              const number = index + 1;
              const first = index === 0;
              return (
                <div key={row.key} className="flex items-end gap-3">
                  <label className="flex w-[232px] shrink-0 flex-col gap-[7px]">
                    <span className={first ? LABEL_CLASSES : 'sr-only'}>
                      Field name{first ? '' : ` ${number}`}
                    </span>
                    <input
                      ref={row.key === focusKey ? focusRef : undefined}
                      type="text"
                      value={row.name}
                      onChange={(event) => updateRow(row.key, { name: event.target.value })}
                      placeholder="e.g. Password"
                      aria-invalid={(invalid && row.name.trim() === '') || undefined}
                      className={classnames(
                        INPUT_CLASSES,
                        invalid && row.name.trim() === '' ? 'border-danger' : 'border-field-border'
                      )}
                    />
                  </label>
                  <label className="flex min-w-0 flex-1 flex-col gap-[7px]">
                    <span className={first ? LABEL_CLASSES : 'sr-only'}>
                      Value{first ? '' : ` ${number}`}
                    </span>
                    <input
                      type="text"
                      autoComplete="off"
                      value={row.value}
                      onChange={(event) => updateRow(row.key, { value: event.target.value })}
                      placeholder="Enter a value"
                      aria-invalid={(invalid && row.value === '') || undefined}
                      className={classnames(
                        INPUT_CLASSES,
                        invalid && row.value === '' ? 'border-danger' : 'border-field-border'
                      )}
                    />
                  </label>
                  {rows.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Remove field ${number}`}
                      onClick={() => handleRemoveRow(row.key)}
                      className="mb-[5px] flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent p-0 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <img src={trashIcon} alt="" width={17} height={17} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleAddRow}
            className="flex cursor-pointer items-center gap-[7px] self-start rounded-lg border-0 bg-transparent px-1 py-2.5 font-sans text-[13px] leading-5 font-semibold text-accent hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-primary"
          >
            <img src={plusIcon} alt="" width={18} height={18} />
            Add field
          </button>
        </section>
      </div>

      <div className="flex items-center justify-end gap-2.5">
        {(showErrors || saveError) && (
          <p role="alert" className="m-0 mr-auto text-[13px] leading-5 text-danger">
            {saveError || 'Give the item a name, and fill in both parts of each field.'}
          </p>
        )}
        <button
          type="button"
          disabled={saving}
          onClick={() => navigate('/vault')}
          className={`${ACTION_BUTTON_CLASSES} border border-accent-border bg-white text-accent enabled:hover:bg-accent-soft`}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className={`${ACTION_BUTTON_CLASSES} border-0 bg-primary text-white enabled:hover:bg-primary-hover`}
        >
          {saving ? 'Saving…' : 'Save item'}
        </button>
      </div>
    </form>
  );
}
