import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AIModelsPage from "./features/settings/AIModelsPage.jsx";
import ConnectionsPage from "./features/settings/ConnectionsPage.jsx";
import AppLayout from "./layouts/AppLayout.jsx";
import Dashboard from "./features/dashboard/Dashboard.jsx";
import WorkspaceSection, { pendingSections } from "./features/dashboard/WorkspaceSection.jsx";
import Studio from "./features/editor/Studio.jsx";
import GitHubWorkspace from "./features/github/GitHubWorkspace.jsx";
import { getSession, startGoogleSignIn, finishGoogleSignIn } from "./api/auth.js";

const authErrors = {
  invalid_state:
    "The sign-in request expired or could not be verified. Please try again.",
  google_denied: "Google sign-in was cancelled.",
  oauth_failed:
    "Google sign-in could not be completed. Check the backend configuration and try again.",
  identity_missing: "Google did not return a verified account identity.",
  account_not_allowed:
    "This Google account is not allowed to access this private MomentGrid workspace.",
  youtube_channel_missing:
    "The approved Google account does not have an accessible YouTube channel.",
  refresh_token_missing:
    "Google did not provide offline access. Try connecting again and approve the requested access.",
  insufficient_scopes:
    "The required YouTube read-only and upload permissions were not granted. Please connect again and approve both.",
};

function SignInPage({ authConfigured, error, loading }) {
  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="brand login-brand">
          <span className="brand-mark" aria-hidden="true">
            M
          </span>
          <strong>MomentGrid</strong>
        </div>
        <p className="login-eyebrow">PRIVATE WORKSPACE</p>
        <h1>Sign in to MomentGrid</h1>
        <p className="login-description">
          This workspace is restricted to authorized Google accounts.
        </p>
        {error && (
          <div className="notice" role="alert">
            {error}
          </div>
        )}
        {!authConfigured && (
          <div className="notice" role="status">
            Google sign-in is not configured yet. Add the required private
            backend environment variables before signing in.
          </div>
        )}
        <button
          className="google-signin-button"
          type="button"
          disabled={!authConfigured || loading}
          onClick={() => startGoogleSignIn("home")}
        >
          Continue with Google
        </button>
        <p className="login-footnote">
          No public registration. Use an authorized Google account.
        </p>
      </section>
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState({
    loading: true,
    authenticated: false,
    authConfigured: false,
    error: "",
  });

  useEffect(() => {
    let active = true;

    getSession()
      .then((result) => {
        if (!active) return;
        if (result.authenticated === true) finishGoogleSignIn();
        setSession({
          loading: false,
          authenticated: result.authenticated === true,
          authConfigured: result.authConfigured === true,
          email: result.email || "",
          error: "",
        });
      })
      .catch((error) => {
        if (!active) return;
        setSession({
          loading: false,
          authenticated: false,
          authConfigured: false,
          error:
            error.message || "The authentication service could not be reached.",
        });
      });

    return () => {
      active = false;
    };
  }, []);

  if (session.loading) {
    return (
      <main className="login-shell">
        <p className="login-loading">Checking private workspace access…</p>
      </main>
    );
  }

  if (!session.authenticated) {
    const query = new URLSearchParams(window.location.search);
    const error = authErrors[query.get("authError")] || session.error;

    return (
      <SignInPage
        authConfigured={session.authConfigured}
        error={error}
        loading={session.loading}
      />
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout email={session.email}><Dashboard /></AppLayout>} />
        {pendingSections.map(section => (
          <Route key={section.path} path={section.path} element={<AppLayout email={session.email}><WorkspaceSection section={section} /></AppLayout>} />
        ))}
        <Route path="/ai-models" element={<AppLayout email={session.email}><AIModelsPage /></AppLayout>} />
        <Route path="/studio" element={<Studio />} />
        <Route
          path="/connections"
          element={<ConnectionsPage email={session.email} />}
        />
        <Route path="/github-workspace" element={<GitHubWorkspace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
