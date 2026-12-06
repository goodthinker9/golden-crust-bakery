import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title: string;
  description?: string;
  image?: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
  path?: string;
}

const SITE_NAME = 'Golden Crust Bakery';
const DEFAULT_DESC =
  'Handcrafted bread, pastries and celebration cakes across three London bakeries. Open from 07:00 daily.';
const SITE_URL = (import.meta.env.VITE_SITE_URL ?? 'https://golden-crust-bakery.vercel.app').replace(
  /\/$/,
  ''
);
const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`;

export function SEO({
  title,
  description,
  image,
  type = 'website',
  noIndex = false,
  path,
}: SEOProps) {
  const fullTitle = title === SITE_NAME ? title : `${title} — ${SITE_NAME}`;
  const desc = description ?? DEFAULT_DESC;
  const img = image ?? DEFAULT_IMAGE;
  const canonical = path ? `${SITE_URL}${path}` : SITE_URL;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={canonical} />
      {noIndex && <meta name="robots" content="noindex,nofollow" />}

      {/* Open Graph */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:image" content={img} />
      <meta property="og:image:width" content="1392" />
      <meta property="og:image:height" content="752" />
      <meta property="og:image:alt" content="Fresh pastries on the Golden Crust bakery counter" />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_GB" />
      <meta property="og:url" content={canonical} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      <meta name="twitter:image" content={img} />
      <meta name="twitter:image:alt" content="Fresh pastries on the Golden Crust bakery counter" />
    </Helmet>
  );
}
