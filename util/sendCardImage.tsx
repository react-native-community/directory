import { type NextApiResponse } from 'next';
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { type ReactElement } from 'react';
import decompress from 'woff2-encoder/decompress';

import { CARD_SIZE } from '~/components/OpenGraph/CardLayout';
import { TimeRange } from '~/util/datetime';

const FONTS_DIR = path.join(process.cwd(), 'public/fonts');

const assetsPromise = Promise.all([
  readFont('Optimistic-Display-Regular.woff2'),
  readFont('Optimistic-Display-Bold.woff2'),
  readFile(path.join(process.cwd(), 'assets/og/waves.svg'), 'base64'),
]);

export async function sendCardImage(
  res: NextApiResponse,
  renderCard: (background: string) => ReactElement
) {
  const [regular, bold, waves] = await assetsPromise;
  const image = new ImageResponse(renderCard(`data:image/svg+xml;base64,${waves}`), {
    ...CARD_SIZE,
    fonts: [
      { name: 'Optimistic Display', data: regular, weight: 400 },
      { name: 'Optimistic Display', data: bold, weight: 700 },
    ],
  });
  const body = Buffer.from(await image.arrayBuffer());

  res.setHeader('Content-Type', 'image/png');
  res.setHeader(
    'Cache-Control',
    `public, max-age=${TimeRange.HOUR}, s-maxage=${TimeRange.DAY}, stale-while-revalidate=${TimeRange.WEEK}`
  );
  res.status(200).send(body);
}

// `next/og` does not support WOFF2, so the website fonts have to be decompressed first.
async function readFont(fileName: string) {
  return Buffer.from(await decompress(await readFile(path.join(FONTS_DIR, fileName))));
}
