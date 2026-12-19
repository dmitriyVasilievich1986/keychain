/**
 * This file contains the Login component.
 * It is used to render the login page.
 */

import axios from 'axios';
import classnames from 'classnames';
import dayjs from 'dayjs';
import Cookies from 'js-cookie';
import { useState, useEffect, useActionState, useId } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import eyeIcon from '@assets/eye.svg';
import lockIcon from '@assets/lock.svg';
import { useAuthAPIClient } from '@utils/apiClient/auth';
import { useClearStore } from '@utils/useClearStore';

import type { LoginFormState } from './types';

/** Bordered box shared by both inputs; the ring shows while the inner input has focus. */
const fieldBoxClass =
  'flex h-12 w-full items-center rounded-lg border bg-field focus-within:ring-2 focus-within:ring-primary/30';

/** Text input sitting inside {@link fieldBoxClass}: transparent, borderless, full width. */
const inputClass =
  'h-full min-w-0 flex-1 border-0 bg-transparent p-0 font-sans text-sm leading-5 text-ink outline-none placeholder:text-ink-muted disabled:cursor-not-allowed';

/**
 * Login page.
 *
 * Renders the brand header and the sign-in card with a show/hide password
 * toggle, clears any existing store state on mount, authenticates on submit via
 * `useActionState`, and redirects to the `redirectTo` query param (defaulting
 * to `/`) on success.
 *
 * @returns The login page.
 */
export function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const { clearAllStores } = useClearStore();
  const id = useId();

  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirectTo') ?? '/';

  const { login } = useAuthAPIClient();
  const navigate = useNavigate();

  // Reset all stores on mount so no stale session data leaks into a new login.
  useEffect(() => {
    clearAllStores();
  }, []);

  const [state, formAction, isPending] = useActionState(
    async (_prevState: LoginFormState, formData: FormData): Promise<LoginFormState> => {
      const username = String(formData.get('username') ?? '');
      const password = String(formData.get('password') ?? '');

      try {
        const response = await login(username, password);
        Cookies.set('accessToken', response.accessToken, {
          expires: dayjs(response.expiresAt).toDate(),
        });
        navigate(redirectTo);
        return { error: '' };
      } catch (error: unknown) {
        if (axios.isAxiosError(error)) {
          return {
            error:
              (error.response?.data as { detail?: string } | undefined)?.detail ||
              'An unknown error occurred',
          };
        }
        return { error: 'An unknown error occurred' };
      }
    },
    { error: '' }
  );

  // Re-show action errors after a fresh submit; typing dismisses them via `isDirty`.
  useEffect(() => {
    setIsDirty(false);
  }, [state]);

  const error = isDirty ? '' : state.error;
  const usernameId = `${id}-username`;
  const passwordId = `${id}-password`;
  const errorId = `${id}-error`;
  const fieldBox = classnames(fieldBoxClass, error ? 'border-danger' : 'border-line-strong');

  return (
    <div className="box-border flex min-h-screen flex-col bg-canvas font-sans **:box-border">
      <header className="flex h-18 shrink-0 items-center bg-night px-12">
        <div className="flex items-center gap-[11px]">
          <span className="flex size-10 items-center justify-center rounded-xl bg-lilac">
            <img src={lockIcon} alt="" width={22} height={22} />
          </span>
          <span className="text-[23px] leading-7 font-bold tracking-[-0.65px] text-white">
            Keychain
          </span>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-8 pt-12 pb-[78px]">
        <div className="flex w-full max-w-[440px] flex-col gap-7 rounded-2xl border border-line bg-white p-9">
          <div className="flex flex-col gap-2">
            <h1 className="m-0 text-4xl leading-[43px] font-bold tracking-[-1.35px] text-ink">
              Sign in
            </h1>
            <p className="m-0 text-sm leading-[22px] text-ink-muted">
              Sign in to access your vault.
            </p>
          </div>

          <form action={formAction} className="flex flex-col gap-7">
            <div className="flex flex-col gap-[18px]">
              <div className="flex flex-col gap-[7px]">
                <label htmlFor={usernameId} className="text-sm leading-5 font-semibold text-ink">
                  Username
                </label>
                <div className={classnames(fieldBox, 'px-3.5')}>
                  <input
                    id={usernameId}
                    name="username"
                    type="text"
                    autoComplete="username"
                    placeholder="Enter your username"
                    className={inputClass}
                    disabled={isPending}
                    aria-invalid={!!error}
                    aria-describedby={error ? errorId : undefined}
                    onChange={() => setIsDirty(true)}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-[7px]">
                <label htmlFor={passwordId} className="text-sm leading-5 font-semibold text-ink">
                  Password
                </label>
                <div className={classnames(fieldBox, 'gap-2 pr-1 pl-3.5')}>
                  <input
                    id={passwordId}
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className={inputClass}
                    disabled={isPending}
                    aria-invalid={!!error}
                    aria-describedby={error ? errorId : undefined}
                    onChange={() => setIsDirty(true)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                    aria-pressed={showPassword}
                    className={classnames(
                      'flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 p-0 focus-visible:outline-2 focus-visible:outline-primary',
                      showPassword ? 'bg-line' : 'bg-transparent hover:bg-line/60'
                    )}
                  >
                    <img src={eyeIcon} alt="" width={16} height={16} />
                  </button>
                </div>
              </div>

              {error && (
                <p id={errorId} role="alert" className="m-0 text-sm leading-5 text-danger">
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[9px] border-0 bg-primary font-sans text-sm leading-5 font-semibold text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-70"
            >
              {isPending && (
                <span
                  aria-hidden="true"
                  className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
              )}
              Sign in
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
