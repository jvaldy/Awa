import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getApiBaseUrl } from '../../../src/lib/api';

type Shop = {
  name: string;
  slug: string;
  description?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  contactUrl?: string | null;
  products: Array<{ id: string; name: string; slug: string; price: string | number }>;
};

async function fetchShop(slug: string): Promise<Shop | null> {
  const response = await fetch(`${getApiBaseUrl()}/public/shops/${slug}`, { cache: 'no-store' });
  if (!response.ok) {
    return null;
  }
  return response.json();
}

export default async function ShopPage({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const shop = await fetchShop(slug);

  if (!shop) {
    notFound();
  }

  return (
    <main style={{ padding: 24, display: 'grid', gap: 16 }}>
      <h1>{shop.name}</h1>
      {shop.description ? <p>{shop.description}</p> : null}
      {shop.contactUrl ? (
        <Link href={shop.contactUrl}>Contacter la boutique</Link>
      ) : null}

      <section>
        <h2>Produits</h2>
        <ul>
          {shop.products.map((product) => (
            <li key={product.id}>
              <Link href={`/produits/${shop.slug}/${product.slug}`}>{product.name}</Link>
              {` — ${product.price}`}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
