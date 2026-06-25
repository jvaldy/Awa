import Link from 'next/link';
import { getApiBaseUrl } from '../src/lib/api';

type Shop = {
  id: string;
  name: string;
  slug: string;
  city?: string | null;
  description?: string | null;
  whatsapp?: string | null;
  phone?: string | null;
  products?: Array<{ id: string; name: string; slug: string }>;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  price: string | number;
  shop: { slug: string; name: string };
};

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, { cache: 'no-store' });
  return response.json();
}

export default async function HomePage() {
  const [shops, products] = await Promise.all([
    fetchJson<Shop[]>('/public/shops'),
    fetchJson<Product[]>('/public/products'),
  ]);

  return (
    <main style={{ padding: 24, display: 'grid', gap: 24 }}>
      <section>
        <h1>AWA</h1>
        <p>Vitrines, produits et contact commerçant.</p>
      </section>

      <section>
        <h2>Boutiques publiques</h2>
        <ul>
          {shops.map((shop) => (
            <li key={shop.id}>
              <Link href={`/boutiques/${shop.slug}`}>{shop.name}</Link>
              {shop.city ? ` — ${shop.city}` : ''}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Produits publics</h2>
        <ul>
          {products.map((product) => (
            <li key={product.id}>
              <Link href={`/produits/${product.shop.slug}/${product.slug}`}>{product.name}</Link>
              {` — ${product.shop.name}`}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

