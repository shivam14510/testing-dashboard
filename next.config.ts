import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function nextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
    allowedDevOrigins: [
      '**.run.app',
      '**.proxy.googlers.com',
      '**.googleusercontent.com',
      '**.google.com',
      '127.0.0.1',
      'localhost',
    ],
    images: {
      unoptimized: true,
    },
    serverExternalPackages: ['cheerio', 'nodemailer', '@google/genai'],
  };
}
