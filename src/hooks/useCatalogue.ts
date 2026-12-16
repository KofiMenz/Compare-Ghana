import { useCallback, useEffect, useMemo, useState } from 'react';
import { getProducts, getPromotions, getShops, lowestPrice } from '../services/products';
import { Product, Promotion, Shop } from '../types';

export interface Catalogue {
  products: Product[];
  shops: Shop[];
  promotions: Promotion[];
  loading: boolean;
  refresh: () => Promise<void>;
  search: (query: string, category?: string, brand?: string, maxPrice?: number) => Product[];
}

export function useCatalogue(): Catalogue {
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, s, pr] = await Promise.all([getProducts(), getShops(), getPromotions()]);
      setProducts(p);
      setShops(s);
      setPromotions(pr);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const search = useCallback(
    (query: string, category?: string, brand?: string, maxPrice?: number) => {
      const q = query.trim().toLowerCase();
      return products.filter((p) => {
        if (category && p.category !== category) return false;
        if (brand && p.brand !== brand) return false;
        if (maxPrice !== undefined && lowestPrice(p) > maxPrice) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.specs.some((s) => s.value.toLowerCase().includes(q))
        );
      });
    },
    [products],
  );

  return useMemo(
    () => ({ products, shops, promotions, loading, refresh: load, search }),
    [products, shops, promotions, loading, load, search],
  );
}
