import { serveV9 } from '../../../../lib/v9page';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  return serveV9(req);
}
