import Head from 'next/head';
import { type PropsWithChildren } from 'react';

import urlWithParams from '~/util/urlWithParams';

const site = {
  title: 'React Native Directory',
  description: 'An interactive directory to find packages for your React Native apps.',
};

const PAGE_IMAGE_URL = 'https://reactnative.directory/api/og/site';

type PageMetaImage = {
  url: string;
  alt: string;
  width: number;
  height: number;
};

export type PageMetaProps = PropsWithChildren<{
  title?: string;
  description?: string;
  path?: string;
  searchQuery?: string | string[];
  image?: PageMetaImage;
}>;

export default function PageMeta({
  title,
  searchQuery,
  path,
  children,
  image,
  description = site.description,
}: PageMetaProps) {
  const pageTitle = `${title ? title + ' • ' : ''}${site.title}`;
  const parsedSearchQuery = Array.isArray(searchQuery) ? searchQuery[0] : searchQuery;
  const finalDescription = parsedSearchQuery
    ? `Search results for keyword: '${parsedSearchQuery}'`
    : description;

  const canonicalUrl =
    path === undefined ? undefined : `https://reactnative.directory${path ? `/${path}` : ''}`;

  const socialImage = image ?? {
    url: urlWithParams(PAGE_IMAGE_URL, { name: title ? path : undefined }),
    alt: pageTitle,
    width: 1200,
    height: 630,
  };

  return (
    <Head>
      <title>{pageTitle}</title>
      <meta name="description" content={description} />

      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:image" content={socialImage.url} />
      <meta property="og:image:alt" content={socialImage.alt} />
      <meta property="og:image:width" content={String(socialImage.width)} />
      <meta property="og:image:height" content={String(socialImage.height)} />

      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={finalDescription} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:image" content={socialImage.url} />
      <meta name="twitter:image:alt" content={socialImage.alt} />

      {canonicalUrl ? <meta property="og:url" content={canonicalUrl} /> : null}
      {canonicalUrl ? <link rel="canonical" href={canonicalUrl} /> : null}

      {children}
    </Head>
  );
}
