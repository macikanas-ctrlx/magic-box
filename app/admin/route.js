import { serveV9 } from '../../lib/v9page';

export const dynamic = 'force-dynamic';

// /admin is the operator admin (V9), served directly so the URL stays /admin.
export async function GET(req) {
  return serveV9(req);
}
