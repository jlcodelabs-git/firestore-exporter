import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';
import { onAuthStateChanged, signInWithEmailAndPassword } from 'firebase/auth';
import { useFirestore } from './hooks/useFirestore';
import { buildCSV } from './utils/exportUtils';

jest.mock('./hooks/useFirestore');
jest.mock('./firebaseConfig', () => ({ auth: {}, CONFIG_STORAGE_KEY: 'firestore-exporter-firebase-config', getFirebaseConfig: () => ({ apiKey: '', authDomain: '', projectId: '', appId: '', storageBucket: '', messagingSenderId: '', measurementId: '' }) }));
jest.mock('firebase/auth', () => ({ getAuth: jest.fn(() => ({})), onAuthStateChanged: jest.fn(), signInWithEmailAndPassword: jest.fn(), signOut: jest.fn() }));
const mockUseFirestore = useFirestore as jest.MockedFunction<typeof useFirestore>;

beforeEach(() => {
  mockUseFirestore.mockReturnValue({ data: [], loading: false, error: null });
  (onAuthStateChanged as jest.Mock).mockImplementation((_auth, callback) => { callback({ uid: 'user', email: 'user@example.com' }); return jest.fn(); });
});

test('validates collection paths and loads a valid path', () => {
  render(<App />);
  fireEvent.change(screen.getByLabelText(/collection path/i), { target: { value: 'users/alice' } });
  fireEvent.click(screen.getByRole('button', { name: /load collection/i }));
  expect(screen.getByRole('alert')).toHaveTextContent('valid collection path');
  fireEvent.change(screen.getByLabelText(/collection path/i), { target: { value: 'users' } });
  fireEvent.click(screen.getByRole('button', { name: /load collection/i }));
  expect(mockUseFirestore).toHaveBeenLastCalledWith('users', 1);
  expect(screen.getByText('No documents found in this collection.')).toBeInTheDocument();
});

test('CSV includes all fields and quotes special characters', () => {
  expect(buildCSV([
    { id: 'one', fields: { name: 'A, "B"', count: 2 } },
    { id: 'two', fields: { note: 'line 1\nline 2' } },
  ])).toBe('"Document ID","name","count","note"\r\n"one","A, ""B""","2",""\r\n"two","","","line 1\nline 2"');
});


test('requires sign in before showing collections', async () => {
  (onAuthStateChanged as jest.Mock).mockImplementation((_auth, callback) => { callback(null); return jest.fn(); });
  render(<App />);
  expect(screen.queryByLabelText(/collection path/i)).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password' } });
  (signInWithEmailAndPassword as jest.Mock).mockResolvedValue({});
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  await waitFor(() => expect(signInWithEmailAndPassword).toHaveBeenCalledWith(expect.anything(), 'user@example.com', 'password'));
  await waitFor(() => expect(screen.getByLabelText('Password')).toHaveValue(''));
});

test('previews one document while reporting all loaded documents', () => {
  mockUseFirestore.mockReturnValue({ data: [
    { id: 'first', fields: { name: 'Alice' } },
    { id: 'second', fields: { name: 'Bob', age: 2 } },
  ], loading: false, error: null });
  render(<App />);
  fireEvent.change(screen.getByLabelText(/collection path/i), { target: { value: 'users' } });
  fireEvent.click(screen.getByRole('button', { name: /load collection/i }));
  expect(screen.getByText(/2 documents · 2 fields/)).toBeInTheDocument();
  expect(screen.getByText('Alice')).toBeInTheDocument();
  expect(screen.queryByText('Bob')).not.toBeInTheDocument();
  expect(screen.getByText(/CSV includes all documents/)).toBeInTheDocument();
});

test('opens Firebase settings with a local storage notice', () => {
  (onAuthStateChanged as jest.Mock).mockImplementation((_auth, callback) => { callback(null); return jest.fn(); });
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Firebase settings' }));
  expect(screen.getByRole('dialog', { name: 'Firebase configuration' })).toBeInTheDocument();
  expect(screen.getByText(/saved only in this browser’s local storage/i)).toBeInTheDocument();
  expect(screen.getByLabelText('Paste your Firebase configuration')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('explains Firestore rules for permission errors', () => {
  mockUseFirestore.mockReturnValue({ data: [], loading: false, error: 'Missing or insufficient permissions.' });
  render(<App />);
  expect(screen.getByText(/Firestore Database → Rules/)).toBeInTheDocument();
  expect(screen.getByText(/allow read: if request.auth != null/)).toBeInTheDocument();
  expect(screen.getByText(/every signed-in user/)).toBeInTheDocument();
});
