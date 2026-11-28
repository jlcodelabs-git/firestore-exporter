import { parseFirebaseConfig, formatFirebaseConfig } from './firebaseConfigText';

const fields = `apiKey: "key",\n authDomain: "example.com",\n projectId: "project",\n storageBucket: "bucket",\n messagingSenderId: "123",\n appId: "app",\n measurementId: "G-$123",`;

test('accepts Firebase fields, an object, or a JavaScript declaration', () => {
  const expected = { apiKey: 'key', authDomain: 'example.com', projectId: 'project', storageBucket: 'bucket', messagingSenderId: '123', appId: 'app', measurementId: 'G-$123' };
  expect(parseFirebaseConfig(fields)).toEqual(expected);
  expect(parseFirebaseConfig(`const firebaseConfig = { ${fields} };`)).toEqual(expected);
  expect(parseFirebaseConfig(JSON.stringify(expected))).toEqual(expected);
  expect(parseFirebaseConfig(formatFirebaseConfig(expected))).toEqual(expected);
});

test('rejects invalid or incomplete configuration', () => {
  expect(() => parseFirebaseConfig('apiKey: "key",')).toThrow(/required fields/);
  expect(() => parseFirebaseConfig('apiKey: doSomething()')).toThrow(/format/);
});
