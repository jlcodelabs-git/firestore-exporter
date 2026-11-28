import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, User } from 'firebase/auth';
import { auth, CONFIG_STORAGE_KEY, getFirebaseConfig } from './firebaseConfig';
import { useFirestore } from './hooks/useFirestore';
import { buildCSV, exportToCSV, formatValue, getColumns } from './utils/exportUtils';
import { formatFirebaseConfig, parseFirebaseConfig } from './utils/firebaseConfigText';
import './App.css';

const CollectionBrowser: React.FC<{ user: User }> = ({ user }) => {
  const [input, setInput] = useState('');
  const [path, setPath] = useState('');
  const [validation, setValidation] = useState('');
  const [revision, setRevision] = useState(0);
  const { data, loading, error } = useFirestore(path, revision);
  const columns = getColumns(data);
  const csvBytes = data.length ? new Blob(['\uFEFF', buildCSV(data)]).size : 0;
  const size = csvBytes < 1024 ? `${csvBytes} B` : csvBytes < 1024 * 1024 ? `${(csvBytes / 1024).toFixed(1)} KB` : `${(csvBytes / (1024 * 1024)).toFixed(1)} MB`;

  const handleLoad = (event: React.FormEvent) => {
    event.preventDefault();
    const value = input.trim().replace(/^\/+|\/+$/g, '');
    const segments = value.split('/');
    if (!value || segments.some(segment => !segment) || segments.length % 2 === 0) {
      setValidation('Enter a valid collection path, such as users or teams/team-id/members.');
      return;
    }
    setValidation('');
    setPath(value);
    setRevision(current => current + 1);
  };

  return (
    <main className="shell">
      <header><div className="account"><span>Signed in as {user.email}</span><button className="secondary" onClick={() => auth && signOut(auth).catch(() => setValidation("Could not sign out. Please try again."))}>Sign out</button></div><p className="eyebrow">FIRESTORE EXPORTER</p><h1>Your data, ready to go.</h1><p>Browse a collection and download its documents as a CSV file.</p></header>
      <section className="panel" aria-label="Collection selection">
        <form onSubmit={handleLoad}>
          <label htmlFor="path">Collection path</label>
          <div className="form-row"><input id="path" value={input} onChange={event => setInput(event.target.value)} placeholder="e.g. users or teams/team-id/members" /><button type="submit" disabled={loading}>{loading ? 'Loading…' : 'Load collection'}</button></div>
          <p className="hint">Enter the path to a collection in the configured Firebase project.</p>
          {validation && <p className="error" role="alert">{validation}</p>}
        </form>
      </section>
      {error && <div className="notice error" role="alert">Could not load collection: {error}
        {/missing or insufficient permissions|permission-denied/i.test(error) && <div className="rules-help">
          <p>In the Firebase console, select your project, open <strong>Firestore Database → Rules</strong>, and add a rule that allows your signed-in user to read the collection. For example, for a top-level collection named <code>users</code>:</p>
          <pre>{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{document} {
      allow read: if request.auth != null;
    }
  }
}`}</pre>
          <p>Replace <code>users</code> with your collection path, keeping <code>{'{document}'}</code> at the end. Merge the match rule into your existing rules, then publish them. For a nested collection, include its full path (for example, <code>teams/{'{teamId}'}/members/{'{document}'}</code>).</p>
          <p>This example allows every signed-in user to read every document in that collection. Adjust the condition to fit your access requirements. <a href="https://firebase.google.com/docs/firestore/security/get-started" target="_blank" rel="noreferrer">Learn about Firestore security rules</a>.</p>
        </div>}
      </div>}
      {loading && <div className="notice" role="status">Loading documents…</div>}
      {!loading && !error && path && <section className="panel results">
        <div className="results-header"><div><p className="eyebrow">COLLECTION</p><h2>{path}</h2><p>{data.length} {data.length === 1 ? 'document' : 'documents'} · {columns.length} fields · {size} estimated CSV size</p></div><button className="secondary" disabled={!data.length} onClick={() => exportToCSV(data, `${path.replace(/\//g, '-')}.csv`)}>Export CSV</button></div>
        {data.length === 0 ? <p className="empty">No documents found in this collection.</p> : <><p className="hint preview-note">Showing the first document. The CSV includes all documents.</p><div className="table-wrap"><table><thead><tr><th>Document ID</th>{columns.map(column => <th key={column}>{column}</th>)}</tr></thead><tbody>{data.slice(0, 1).map(row => <tr key={row.id}><td>{row.id}</td>{columns.map(column => <td key={column}>{formatValue(row.fields[column])}</td>)}</tr>)}</tbody></table></div></>}
      </section>}
    </main>
  );
};
const AppContent: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(Boolean(auth));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [configText, setConfigText] = useState(() => formatFirebaseConfig(getFirebaseConfig()));
  const [settingsError, setSettingsError] = useState('');

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, currentUser => {
    setUser(currentUser);
    setChecking(false);
  }, () => {
    setError('Could not check your sign-in status. Please reload and try again.');
    setChecking(false);
    });
  }, []);

  const handleSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!auth) {
      setError('Add your Firebase configuration using the gear before signing in.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword('');
    } catch {
      setError('Could not sign in. Check your email and password and try again.');
    } finally {
      setBusy(false);
    }
  };

  const saveConfig = (event: React.FormEvent) => {
    event.preventDefault();
    let config;
    try {
      config = parseFirebaseConfig(configText);
    } catch (err) {
      setSettingsError(err instanceof Error ? err.message : 'Invalid Firebase configuration.');
      return;
    }
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
      window.location.reload();
    } catch {
      setSettingsError('Could not save settings in this browser. Check that local storage is enabled.');
    }
  };

  const clearConfig = () => {
    try {
      localStorage.removeItem(CONFIG_STORAGE_KEY);
      window.location.reload();
    } catch {
      setSettingsError('Could not clear settings in this browser. Check that local storage is enabled.');
    }
  };

  if (checking) return <main className="shell"><p role="status">Checking sign-in…</p></main>;
  if (user) return <CollectionBrowser key={user.uid} user={user} />;
  return <main className="shell login-shell">
    <header className="login-header"><button type="button" className={`settings-button secondary${!auth ? ' settings-needed' : ''}`} aria-label="Firebase settings" onClick={() => { setConfigText(formatFirebaseConfig(getFirebaseConfig())); setSettingsError(''); setSettingsOpen(true); }}><span aria-hidden="true">⚙</span></button><p className="eyebrow">FIRESTORE EXPORTER</p><h1>Welcome back.</h1><p>Sign in to access your collections.</p></header>
    <section className="panel">{!auth && <p className="hint setup-notice" role="status">Add your Firebase configuration using the gear to get started.</p>}<form onSubmit={handleSignIn}>
      <label htmlFor="email">Email</label>
      <input id="email" className="login-input" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />
      <label htmlFor="password">Password</label>
      <input id="password" className="login-input" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form></section>
    {settingsOpen && <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}>
      <section className="modal panel" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={event => event.stopPropagation()} onKeyDown={event => { if (event.key === 'Escape') setSettingsOpen(false); }}>
        <div className="modal-heading"><div><p className="eyebrow">PROJECT SETTINGS</p><h2 id="settings-title">Firebase configuration</h2></div><button type="button" className="close-button secondary" aria-label="Close settings" onClick={() => setSettingsOpen(false)}>×</button></div>
        <p className="hint settings-note">These settings are saved only in this browser’s local storage. Saving reloads the app and connects to this Firebase project. Clearing saved settings reloads the app; add a configuration again to sign in.</p>
        <form onSubmit={saveConfig}>
          <label htmlFor="firebase-config">Paste your Firebase configuration</label>
          <p className="hint config-hint">Paste the configuration object from the Firebase console, or just its fields.</p>
          <textarea id="firebase-config" className="config-textarea" spellCheck={false} required value={configText} onChange={event => setConfigText(event.target.value)} />
          {settingsError && <p className="error" role="alert">{settingsError}</p>}
          <div className="modal-actions"><button type="button" className="secondary clear-settings" onClick={clearConfig}>Clear saved settings</button><button type="button" className="secondary" onClick={() => setSettingsOpen(false)}>Cancel</button><button type="submit">Save settings</button></div>
        </form>
      </section>
    </div>}
  </main>;
};
const App: React.FC = () => (
  <div className="app-layout">
    <AppContent />
    <footer className="site-footer">
      <span>© 2005 · Made by <a href="https://jlcodelabs.com">jlcodelabs.com</a></span>
      <a href="mailto:jlcodelabs@gmail.com">jlcodelabs@gmail.com</a>
    </footer>
  </div>
);
export default App;
