import { type NextApiRequest, type NextApiResponse } from 'next';

import data from '~/assets/data.json';
import PackageCard from '~/components/OpenGraph/PackageCard';
import { type DataAssetType } from '~/types';
import { parseQueryParams } from '~/util/queryParams';
import { sendCardImage } from '~/util/sendCardImage';

const DATASET = data as DataAssetType;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { name } = parseQueryParams(req.query);
  const library = DATASET.libraries.find(({ npmPkg }) => npmPkg === name);

  if (!library) {
    res.status(404).json({ error: 'Package not found in the directory.' });
    return;
  }

  await sendCardImage(res, background => <PackageCard library={library} background={background} />);
}
