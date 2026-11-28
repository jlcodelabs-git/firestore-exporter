const keys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId', 'measurementId'] as const;
type ConfigKey = typeof keys[number];
export type FirebaseConfigValues = Record<ConfigKey, string>;

export const formatFirebaseConfig = (config: FirebaseConfigValues): string =>
  keys.map(key => `  ${key}: ${JSON.stringify(config[key])},`).join('\n');

export const parseFirebaseConfig = (text: string): FirebaseConfigValues => {
  // Accept a list of properties, an object, or Firebase's `const firebaseConfig = { ... };` snippet.
  let input = text.trim().replace(/^(?:const|let|var)\s+firebaseConfig\s*=\s*/, '').trim();
  if (input.startsWith('{')) {
    input = input.replace(/;\s*$/, '').trim();
    if (!input.endsWith('}')) throw new Error('The configuration object is missing its closing brace.');
    input = input.slice(1, -1);
  }
  const values = Object.fromEntries(keys.map(key => [key, ''])) as FirebaseConfigValues;
  const property = /^\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z][\w]*))\s*:\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*(?:,|$)/;
  while (input.trim()) {
    const match = input.match(property);
    if (!match) throw new Error('Check the configuration format. Each field should have a quoted value and be separated by a comma.');
    const key = (match[1] || match[2] || match[3]) as ConfigKey;
    if (!keys.includes(key)) throw new Error(`Unrecognized Firebase field: ${key}.`);
    const raw = match[4];
    try {
      values[key] = raw[0] === '"' ? JSON.parse(raw) : raw.slice(1, -1).replace(/\\(['\\])/g, '$1');
    } catch {
      throw new Error(`Invalid value for ${key}.`);
    }
    input = input.slice(match[0].length);
  }
  const missing = (['apiKey', 'authDomain', 'projectId', 'appId'] as ConfigKey[]).filter(key => !values[key].trim());
  if (missing.length) throw new Error(`Add the required fields: ${missing.join(', ')}.`);
  return values;
};
