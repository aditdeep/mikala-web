import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const nextConfig = {
  reactStrictMode: true,
  // build untuk VPS: `NEXT_STANDALONE=1 next build`; tanpa env ini build Vercel tetap seperti biasa
  ...(process.env.NEXT_STANDALONE && {
    output: 'standalone',
    experimental: { outputFileTracingRoot: path.resolve(__dirname, '../..') },
  }),
  // alamat lama halaman link bio
  async redirects() { return [{ source: '/linktree/:slug', destination: '/hub/:slug', permanent: true }]; },
  transpilePackages: ['@mikala/ui', '@mikala/lib', '@mikala/hooks', '@mikala/store', '@mikala/types'],
  webpack: (config) => {
    config.resolve.alias['@mikala/ui'] = path.resolve(__dirname, '../../packages/ui/src/index.ts');
    config.resolve.alias['@mikala/lib'] = path.resolve(__dirname, '../../packages/lib/index.ts');
    config.resolve.alias['@mikala/hooks'] = path.resolve(__dirname, '../../packages/hooks/index.ts');
    config.resolve.alias['@mikala/store'] = path.resolve(__dirname, '../../packages/store/index.ts');
    config.resolve.alias['@mikala/types'] = path.resolve(__dirname, '../../packages/types/index.ts');
    config.resolve.alias['@'] = path.resolve(__dirname);
    return config;
  },
};
export default nextConfig;
