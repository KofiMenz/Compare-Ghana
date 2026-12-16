import { useCallback, useEffect, useState } from 'react';
import { getCompareList, getFavourites, toggleCompare, toggleFavourite } from '../services/storage';

export function useFavourites() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    getFavourites().then(setIds);
  }, []);

  const toggle = useCallback(async (id: string) => {
    const added = await toggleFavourite(id);
    setIds((prev) => (added ? [...prev, id] : prev.filter((x) => x !== id)));
    return added;
  }, []);

  return { favouriteIds: ids, isFavourite: (id: string) => ids.includes(id), toggle };
}

export function useCompareList() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    getCompareList().then(setIds);
  }, []);

  const toggle = useCallback(async (id: string) => {
    const next = await toggleCompare(id);
    setIds(next);
    return next;
  }, []);

  return { compareIds: ids, inCompare: (id: string) => ids.includes(id), toggle };
}
