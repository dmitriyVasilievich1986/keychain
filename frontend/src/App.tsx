/**
 * @fileoverview Root application component.
 *
 * Renders the {@link Navbar} (hidden on `/login` and `/vault`) and declares the client-side routes,
 * lazily loading page components to keep the initial bundle small. Password
 * routes are guarded by {@link ProtectedRoute}, and unknown or root paths
 * redirect to `/password`.
 */

import './App.css';
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router';

import { Navbar } from '@components/navbar';
import { ProtectedRoute } from '@components/protectedRoute';

const Login = lazy(() => import('@pages/login').then((module) => ({ default: module.Login })));
const Password = lazy(() =>
  import('@pages/password').then((module) => ({ default: module.Password }))
);
const CreatePassword = lazy(() =>
  import('@pages/createPassword').then((module) => ({ default: module.CreatePassword }))
);
const Profile = lazy(() =>
  import('@pages/profile').then((module) => ({ default: module.Profile }))
);
const Vault = lazy(() => import('@pages/vault').then((module) => ({ default: module.Vault })));

/**
 * Whether a path belongs to a page that brings its own header, so the global navbar is hidden.
 *
 * @param pathname - The current location's path.
 * @returns `true` for `/login` and the `/vault` pages.
 */
function hasOwnHeader(pathname: string): boolean {
  return pathname === '/login' || pathname === '/vault' || pathname.startsWith('/vault/');
}

/**
 * Root application component.
 *
 * Renders the {@link Navbar} (except on `/login` and `/vault`, which have
 * their own header) and declares the client-side routes, lazily loading page components
 * to keep the initial bundle small. Password routes are guarded by
 * {@link ProtectedRoute}, and unknown or root paths redirect to `/password`.
 *
 * @returns The application's navbar and routed page content.
 */
function App() {
  const { pathname } = useLocation();

  return (
    <>
      {!hasOwnHeader(pathname) && <Navbar />}
      <Suspense fallback={null}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/password" replace />} />
          <Route
            path="/password"
            element={
              <ProtectedRoute>
                <Password />
              </ProtectedRoute>
            }
          />
          <Route
            path="/password/create"
            element={
              <ProtectedRoute>
                <CreatePassword />
              </ProtectedRoute>
            }
          />
          <Route
            path="/password/:passwordId"
            element={
              <ProtectedRoute>
                <Password />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vault"
            element={
              <ProtectedRoute>
                <Vault />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vault/new"
            element={
              <ProtectedRoute>
                <Vault mode="create" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vault/:passwordId"
            element={
              <ProtectedRoute>
                <Vault />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vault/:passwordId/edit"
            element={
              <ProtectedRoute>
                <Vault mode="edit" />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/password" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;
