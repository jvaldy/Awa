import { notFound } from 'next/navigation';
import { getApiBaseUrl } from '../../../../src/lib/api';

type Product = {
  name: string;
  slug: string;
  description?: string | null;
  price: string | number;
  stock: number;
  isAvailable: boolean;
  shop: { name: string; slug: string; whatsapp?: string | null; phone?: string | null };
};

async function fetchProduct(shopSlug: string, slug: string): Promise<Product | null> {
  const response = await fetch(`${getApiBaseUrl()}/public/products/${shopSlug}/${slug}`, { cache: 'no-store' });
  if (!response.ok) {
    return null;
  }
  return response.json();
}

export default async function ProductPage({
  params,
}: {
  params: { shopSlug: string; slug: string };
}) {
  const { shopSlug, slug } = params;
  const product = await fetchProduct(shopSlug, slug);

  if (!product) {
    notFound();
  }

  const contactUrl = product.shop.whatsapp
    ? `https://wa.me/${product.shop.whatsapp.replace(/\D/g, '')}`
    : product.shop.phone
      ? `tel:${product.shop.phone}`
      : null;

  return (
    <main style={{ padding: 24, display: 'grid', gap: 16 }}>
      <h1>{product.name}</h1>
      {product.description ? <p>{product.description}</p> : null}
      <p>Prix: {product.price}</p>
      <p>Stock: {product.stock}</p>
      <p>Disponible: {product.isAvailable ? 'Oui' : 'Non'}</p>
      {contactUrl ? <a href={contactUrl}>Contacter le commerçant</a> : null}
    </main>
  );
}
