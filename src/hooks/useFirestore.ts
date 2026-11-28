import { useEffect, useState } from 'react';
import { db, collection, getDocs } from '../firebaseConfig';

export interface FirestoreRow {
  id: string;
  fields: Record<string, unknown>;
}

export const useFirestore = (collectionPath: string, revision = 0) => {
  const [data, setData] = useState<FirestoreRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!collectionPath) {
      setData([]);
      setError(null);
      setLoading(false);
      return () => { active = false; };
    }
    if (!db) {
      setError('Configure Firebase before loading a collection.');
      setLoading(false);
      return () => { active = false; };
    }
    setLoading(true);
    setError(null);
    setData([]);
    getDocs(collection(db, collectionPath)).then(snapshot => {
      if (active) setData(snapshot.docs.map(doc => ({ id: doc.id, fields: doc.data() })));
    }).catch((err: unknown) => {
      if (active) {
        const permissionDenied = typeof err === 'object' && err !== null && 'code' in err && (err as { code?: string }).code === 'permission-denied';
        setError(permissionDenied ? 'Missing or insufficient permissions.' : err instanceof Error ? err.message : 'Could not load the collection.');
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [collectionPath, revision]);

  return { data, loading, error };
};
