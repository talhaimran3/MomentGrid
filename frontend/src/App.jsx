import { lazy, Suspense, useEffect, useState, useRef } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import ResearchPage from "./features/research/ResearchPage.jsx";
import AIModelsPage from "./features/settings/AIModelsPage.jsx";
import AssistantPage from "./features/assistant/AssistantPage.jsx";
import KnowledgePage from "./features/knowledge/KnowledgePage.jsx";
import ConnectionsPage from "./features/settings/ConnectionsPage.jsx";
import AppLayout from "./layouts/AppLayout.jsx";
import JobTray from "./features/projects/JobTray.jsx";

import Dashboard from "./features/dashboard/Dashboard.jsx";
import WorkspaceSection, { pendingSections } from "./features/dashboard/WorkspaceSection.jsx";
import { MediaLibrary, Processing, Approvals, WorkspaceSettings, Analytics, Planner } from "./features/dashboard/ProductionPages.jsx";
import PublishingPage from "./features/publishing/PublishingPage.jsx";

import GitHubWorkspace from "./features/github/GitHubWorkspace.jsx";
import { getSession, startGoogleSignIn, finishGoogleSignIn } from "./api/auth.js";
const Projects = lazy(() => import('./features/dashboard/Projects.jsx'));
const Automation = lazy(() => import('./features/automation/Automation.jsx'));
const Studio = lazy(() => import('./features/editor/Studio.jsx'));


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
  session_expired:
    "Your MomentGrid session expired. Sign in again before connecting YouTube.",
  refresh_token_missing:
    "Google did not provide offline access. Try connecting again and approve the requested access.",
  analytics_channel_mismatch: "Analytics authorization must use the currently connected YouTube channel.",
  insufficient_scopes:
    "The required YouTube read-only and upload permissions were not granted. Please connect again and approve both.",
};

function StudioEntry() {
  const {search} = useLocation();
  const params = new URLSearchParams(search);
  const group = params.get('group');
  const project = params.get('project');
  const identity=useRef({project,group,key:project+':'+group});
  // First save adds a project ID with replace; do not remount an unsaved editor.
  if (identity.current.group!==group || (identity.current.project && identity.current.project!==project)) {
    identity.current={project,group,key:project+':'+group};
  } else identity.current.project=project;
  return <Studio key={identity.current.key}/>;
}

function PublicNav({ authenticated, loading }) {
  return <header className="public-nav">
    <span className="public-brand">MomentGrid<span aria-hidden="true">.</span></span>
    <nav aria-label="Public navigation">
      <Link to="/">Home</Link>
      {loading ? <span role="status">Checking session…</span> :
        <Link className="public-button" to={authenticated ? "/dashboard" : "/login"}>{authenticated ? "Dashboard" : "Login"}</Link>}
    </nav>
  </header>;
}

function PublicHome({ session }) {
  const destination = session.authenticated ? "/dashboard" : "/login";
  return <div className="public-site">
    <PublicNav authenticated={session.authenticated} loading={session.loading} />
    <main className="public-content">
      <section className="public-hero">
        <div>
          <p className="public-kicker">YOUR VIDEO PRODUCTION WORKSPACE</p>
          <h1>Make every<br />moment count.</h1>
          <p>Turn long-form footage into short-form content. Import, edit and organize your videos in one focused workspace.</p>
          {!session.loading && <Link className="public-button" to={destination}>{session.authenticated ? "Open dashboard" : "Get started"} <span aria-hidden="true">↗</span></Link>}
        </div>
        <div className="public-preview" aria-hidden="true">
          <div className="public-preview-top">MOMENTGRID / STUDIO</div>
          <div className="public-preview-screen"><div className="public-preview-video">▶</div></div>
          <div className="public-preview-track"><span/><span/><span/></div>
          <div className="public-preview-track public-preview-audio"><span/><span/></div>
        </div>
      </section>
      <section className="public-features">
        <h2>One workspace.<br />Complete control.</h2>
        <div className="public-feature-grid">
          {[
            ["01", "Import", "Bring your source footage into Studio."],
            ["02", "Edit", "Shape your clips with a focused editing workflow."],
            ["03", "Organize", "Keep production and connected tools in one place."],
            ["04", "Create", "Build your short-form content workflow."]
          ].map(([number, title, description]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{description}</p></article>)}
        </div>
      </section>
      <section className="public-cta"><h2>Your content.<br/>Your workflow.</h2>{!session.loading && <Link className="public-button" to={destination}>{session.authenticated ? "Open dashboard" : "Login to MomentGrid"} ↗</Link>}</section>
    </main>
    <footer className="public-footer">© {new Date().getFullYear()} MomentGrid <span>Private workspace</span></footer>
  </div>;
}

function LoginRoute({ session }) {
  const { search } = useLocation();
  const query = new URLSearchParams(search);
  const completedWithoutSession = query.get("auth") === "connected" && !session.loading && !session.authenticated;
  const error = authErrors[query.get("authError")] || (completedWithoutSession ? "Google sign-in finished, but MomentGrid could not verify the new session. Please try again." : session.error);
  if (session.loading) return <main className="login-shell"><p role="status">Checking private workspace access…</p></main>;
  if (session.authenticated) return <Navigate to={session.redirectTo || "/dashboard"} replace />;
  return <div className="public-site"><PublicNav authenticated={false} /><SignInPage authConfigured={session.authConfigured} error={error} loading={session.loading}/></div>;
}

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
        const redirectTo = result.authenticated === true ? finishGoogleSignIn() : "";
        setSession({
          loading: false,
          redirectTo,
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
          redirectTo: "",
          error:
            error.message || "The authentication service could not be reached.",
        });
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={new URLSearchParams(window.location.search).has("authError") && !session.authenticated ? <Navigate to={"/login" + window.location.search} replace /> : <PublicHome session={session} />} />
        <Route path="/login" element={<LoginRoute session={session} />} />
        {session.loading ? <Route path="*" element={<main className="login-shell"><p role="status">Checking private workspace access…</p></main>} /> :
          !session.authenticated ? <Route path="*" element={<Navigate to={"/login" + window.location.search} replace />} /> :
          <>
            <Route path="/dashboard" element={<AppLayout email={session.email}><Dashboard /></AppLayout>} />
            {pendingSections.filter(section => !["/projects", "/research", "/media-library", "/processing", "/settings", "/analytics"].includes(section.path)).map(section => (
          <Route key={section.path} path={section.path} element={<AppLayout email={session.email}><WorkspaceSection section={section} /></AppLayout>} />
        ))}
        <Route path="/media-library" element={<AppLayout email={session.email}><MediaLibrary /></AppLayout>} />
        <Route path="/automation" element={<AppLayout email={session.email}><Suspense fallback={<p role="status">Loading automation…</p>}><Automation /></Suspense></AppLayout>} />
        <Route path="/processing" element={<AppLayout email={session.email}><Processing /></AppLayout>} />
        <Route path="/analytics" element={<AppLayout email={session.email}><Analytics /></AppLayout>} />
        <Route path="/planner" element={<AppLayout email={session.email}><Planner /></AppLayout>} />
        <Route path="/settings" element={<AppLayout email={session.email}><WorkspaceSettings /></AppLayout>} />
        <Route path="/approvals" element={<AppLayout email={session.email}><Approvals /></AppLayout>} />
        <Route path="/research" element={<AppLayout email={session.email}><ResearchPage /></AppLayout>} />
        <Route path="/publishing" element={<AppLayout email={session.email}><PublishingPage /></AppLayout>} />
        <Route path="/projects" element={<AppLayout email={session.email}><Suspense fallback={<p className="mg-page-loading" role="status">Loading projects…</p>}><Projects /></Suspense></AppLayout>} />
        <Route path="/assistant" element={<AppLayout email={session.email}><AssistantPage /></AppLayout>} />
        <Route path="/knowledge" element={<AppLayout email={session.email}><KnowledgePage /></AppLayout>} />
        <Route path="/ai-models" element={<AppLayout email={session.email}><AIModelsPage /></AppLayout>} />
        <Route path="/studio" element={<Suspense fallback={<p className="mg-page-loading" role="status">Loading Studio…</p>}><StudioEntry /></Suspense>} />
        <Route
          path="/connections"
          element={<AppLayout email={session.email}><ConnectionsPage /></AppLayout>}
        />
        <Route path="/github-workspace" element={<AppLayout email={session.email}><GitHubWorkspace /></AppLayout>} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </>
        }
      </Routes>
      {session.authenticated && <JobTray/>}
    </BrowserRouter>
  );
}
