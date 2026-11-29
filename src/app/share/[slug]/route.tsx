import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { sharePages } from '@/lib/social';

export const dynamic = 'force-static';
export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(sharePages).map(slug => ({ slug })); }
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = sharePages[slug];
  if (!page) return new Response('Not found', { status: 404 });
  const [font, sans, artwork] = await Promise.all([
    readFile(join(process.cwd(), 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff')),
    readFile(join(process.cwd(), 'node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf')),
    page.photo === 'hoodie-front.webp' ? readFile(join(process.cwd(), 'public/hoodie-front.webp')) :
      page.photo === 'open-shipping-box.webp' ? readFile(join(process.cwd(), 'public/open-shipping-box.webp')) :
      page.photo === 'thanksgiving-platter-main.webp' ? readFile(join(process.cwd(), 'public/thanksgiving-platter-main.webp')) :
      readFile(join(process.cwd(), 'src/app/icon.png')),
  ]);
  const png = await sharp(artwork).resize(340, 400, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toBuffer();
  return new ImageResponse(
    <div style={{ display: 'flex', width: '100%', height: '100%', background: '#f6f8fb', padding: 48, color: '#171315', fontFamily: 'Geist' }}>
      <div style={{ display: 'flex', width: '100%', height: '100%', borderRadius: 32, background: '#fff', padding: 44, alignItems: 'center', borderBottom: '12px solid #eb2327' }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 670, paddingRight: 30 }}>
          <div style={{ fontFamily: 'Anton', color: '#eb2327', fontSize: 36, marginBottom: 24 }}>CHUNKI CHIP</div>
          <div style={{ fontFamily: 'Anton', fontSize: page.title.length > 26 ? 60 : 72, lineHeight: 1.12 }}>{page.title}</div>
          <div style={{ fontSize: 25, lineHeight: 1.4, marginTop: 26 }}>{page.subtitle}</div>
          <div style={{ fontSize: 21, color: '#eb2327', marginTop: 30 }}>chunkichip.com</div>
        </div>
        {/* Embedded, local artwork keeps share cards independent of external image hosts. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${png.toString('base64')}`} alt="" width={340} height={400} style={{ objectFit: 'contain' }}/>
      </div>
    </div>, { width: 1200, height: 630, fonts: [{ name: 'Anton', data: font, weight: 400, style: 'normal' }, { name: 'Geist', data: sans, weight: 400, style: 'normal' }], headers: { 'Cache-Control': 'public, max-age=86400' } },
  );
}
