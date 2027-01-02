import { type NextApiRequest, type NextApiResponse } from 'next';

import PageCard from '~/components/OpenGraph/PageCard';
import { HOME_CARD, PAGE_META } from '~/util/pageMeta';
import { parseQueryParams } from '~/util/queryParams';
import { sendCardImage } from '~/util/sendCardImage';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { name } = parseQueryParams(req.query);
  const page = Object.values(PAGE_META).find(({ path }) => path === name) ?? HOME_CARD;

  await sendCardImage(res, background => (
    <PageCard title={page.title} description={page.description} background={background} />
  ));
}
