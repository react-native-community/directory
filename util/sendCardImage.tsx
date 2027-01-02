import { type NextApiResponse } from 'next';
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { type ReactElement } from 'react';

import { CARD_SIZE } from '~/components/OpenGraph/CardLayout';
import { TimeRange } from '~/util/datetime';

const ASSETS_DIR = path.join(process.cwd(), 'assets/og');

const assetsPromise = Promise.all([
  readFile(path.join(ASSETS_DIR, 'Optimistic-Display-Regular.woff')),
  readFile(path.join(ASSETS_DIR, 'Optimistic-Display-Bold.woff')),
  readFile(path.join(ASSETS_DIR, 'waves.svg'), 'base64'),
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
