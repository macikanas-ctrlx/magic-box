/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['ffmpeg-static', '@sparticuz/chromium', 'puppeteer-core'],
  outputFileTracingIncludes: {
    '/api/**/*': ['./node_modules/ffmpeg-static/ffmpeg', './node_modules/@sparticuz/chromium/bin/**'],
  },
};
export default nextConfig;
