import { NextResponse } from 'next/server';
import QRCode from 'qrcode';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public QR-code image endpoint: `/api/qr?data=<url>&size=320`. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const data = (sp.get('data') ?? '').trim();
  if (!data || data.length > 600) {
    return NextResponse.json({ error: { code: 'invalid_data', message: 'invalid_data' } }, { status: 400 });
  }
  const requested = Number(sp.get('size'));
  const width = Number.isFinite(requested) ? Math.min(1024, Math.max(96, Math.round(requested))) : 320;

  try {
    const png = await QRCode.toBuffer(data, {
      type: 'png',
      width,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0b3d26', light: '#ffffff' },
    });
    return new NextResponse(new Uint8Array(png), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return NextResponse.json({ error: { code: 'qr_failed', message: 'qr_failed' } }, { status: 500 });
  }
}
