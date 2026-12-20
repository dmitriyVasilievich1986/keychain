/**
 * @fileoverview Root application component.
 *
 * Declares the client-side routes, lazily loading page components to keep the initial bundle
 * small. Vault routes are guarded by {@link ProtectedRoute}, and unknown or root paths redirect to
 * `/vault`.
 */

import './App.css';
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router';

import { ProtectedRoute } from '@components/protectedRoute';

const Login = lazy(() => import('@pages/login').then((module) => ({ default: module.Login })));
const Vault = lazy(() => import('@pages/vault').then((module) => ({ default: module.Vault })));

/**
 * Root application component.
 *
 * Declares the client-side routes: `/login`, and the vault pages (the vault, a new item, an item
 * and its edit screen), which require a session. Pages are lazily loaded to keep the initial
 * bundle small, and unknown or root paths redirect to `/vault`.
 *
 * @returns The routed page content.
 */
function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/vault" replace />} />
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
        <Route path="*" element={<Navigate to="/vault" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
