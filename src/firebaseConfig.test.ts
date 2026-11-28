import { auth, db, getFirebaseConfig } from './firebaseConfig';

test('starts without Firebase services when configuration is empty', () => {
  expect(getFirebaseConfig().apiKey).toBe('');
  expect(auth).toBeNull();
  expect(db).toBeNull();
});
