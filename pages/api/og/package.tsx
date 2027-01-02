import { type NextApiRequest, type NextApiResponse } from 'next';
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import data from '~/assets/data.json';
import PackageCard from '~/components/OpenGraph/PackageCard';
import { type DataAssetType } from '~/types';
import { TimeRange } from '~/util/datetime';
import { parseQueryParams } from '~/util/queryParams';

const DATASET = data as DataAssetType;
const FONTS_DIR = path.join(process.cwd(), 'assets/fonts');

const fontsPromise = Promise.all([
  readFile(path.join(FONTS_DIR, 'Optimistic-Display-Regular.woff')),
  readFile(path.join(FONTS_DIR, 'Optimistic-Display-Bold.woff')),
]);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { name } = parseQueryParams(req.query);
  const library = DATASET.libraries.find(({ npmPkg }) => npmPkg === name);

  if (!library) {
    res.status(404).json({ error: 'Package not found in the directory.' });
    return;
  }

  const [regular, bold] = await fontsPromise;
  const image = new ImageResponse(<PackageCard library={library} />, {
    width: 1200,
    height: 630,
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
