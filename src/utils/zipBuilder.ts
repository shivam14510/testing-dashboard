import { Project } from '../types';

export interface ZipFileEntry {
  name: string;
  content: string | Uint8Array;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Pure TypeScript multi-file ZIP builder (Store method 0, zero external dependencies).
 */
export function createZipBlob(entries: ZipFileEntry[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes =
      typeof entry.content === 'string'
        ? encoder.encode(entry.content)
        : entry.content;
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true); // UTF-8
    cv.setUint16(10, 0, true); // STORE
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((u) => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer),
    ...centralParts.map((u) => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer),
    endRecord.buffer.slice(endRecord.byteOffset, endRecord.byteOffset + endRecord.byteLength) as ArrayBuffer,
  ];

  return new Blob(blobParts, { type: 'application/zip' });
}

function extractBodyContent(html: string, fallbackName: string): string {
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const rawBody = bodyMatch ? bodyMatch[1] : html;
  return rawBody
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\bclass=/g, 'className=')
    .replace(/\bfor=/g, 'htmlFor=')
    .replace(/<(img|input|br|hr|meta|link)([^>]*?)(?<!\/)>/gi, '<$1$2 />')
    .trim() || `<div className="min-h-screen bg-slate-950 text-slate-100 p-10"><h1>${fallbackName}</h1></div>`;
}

export function buildExportBundleFiles(
  project: Project,
  format: 'standalone' | 'react' | 'vite'
): { filename: string; files: ZipFileEntry[] } {
  const slug =
    project.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'studio-project';

  const mainHtml =
    project.codeFiles?.find((f) => f.name === 'index.html')?.content ||
    project.codeFiles?.[0]?.content ||
    `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${project.name}</title></head><body><h1>${project.name}</h1></body></html>`;

  const extraCodeFiles: ZipFileEntry[] = (project.codeFiles || [])
    .filter((f) => f.name !== 'index.html' && f.content)
    .map((f) => ({ name: f.name, content: f.content }));

  const originUrl = project.url && project.url !== 'https://example.com' ? project.url : 'https://example.com';
  const discovered = project.discoveredPages?.length
    ? project.discoveredPages.map((p) => `  <url><loc>${p.url}</loc></url>`).join('\n')
    : `  <url><loc>${originUrl}</loc></url>`;

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${discovered}\n</urlset>\n`;
  const robotsTxt = `User-agent: *\nAllow: /\nSitemap: ${originUrl.replace(/\/$/, '')}/sitemap.xml\n`;

  if (format === 'standalone') {
    const readme = `# ${project.name} — Standalone Production Bundle\n\nClient: ${project.clientName}\nURL: ${project.url}\nExported: ${new Date().toISOString()}\n\nDeploy by uploading \`index.html\`, \`robots.txt\`, and \`sitemap.xml\` to Vercel, Netlify, Cloudflare Pages, or any static host.\n`;
    return {
      filename: `${slug}-standalone-bundle.zip`,
      files: [
        { name: 'index.html', content: mainHtml },
        ...extraCodeFiles,
        { name: 'robots.txt', content: robotsTxt },
        { name: 'sitemap.xml', content: sitemapXml },
        { name: 'README.md', content: readme },
      ],
    };
  }

  const jsxBody = extractBodyContent(mainHtml, project.name);
  const componentSource = `import React from 'react';

export function LandingPage() {
  return (
    <div className="min-h-screen antialiased">
      ${jsxBody}
    </div>
  );
}

export default LandingPage;
`;

  if (format === 'react') {
    const readme = `# ${project.name} — React / Next.js Component Bundle\n\nImport \`LandingPage\` from \`./LandingPage\` in your React or Next.js page.\nEnsure Tailwind CSS is configured in your host project.\n`;
    return {
      filename: `${slug}-react-component.zip`,
      files: [
        { name: 'LandingPage.tsx', content: componentSource },
        { name: 'index.css', content: '@import "tailwindcss";\n' },
        { name: 'README.md', content: readme },
      ],
    };
  }

  // 'vite' full project
  const pkgJson = JSON.stringify(
    {
      name: slug,
      private: true,
      version: '1.0.0',
      type: 'module',
      scripts: {
        dev: 'vite',
        build: 'tsc -b && vite build',
        preview: 'vite preview',
      },
      dependencies: {
        react: '^19.0.0',
        'react-dom': '^19.0.0',
      },
      devDependencies: {
        '@tailwindcss/vite': '^4.0.0',
        '@types/react': '^19.0.0',
        '@types/react-dom': '^19.0.0',
        '@vitejs/plugin-react': '^4.3.4',
        tailwindcss: '^4.0.0',
        typescript: '~5.7.2',
        vite: '^6.0.0',
      },
    },
    null,
    2
  );

  const viteConfig = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
`;

  const viteIndexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${project.name}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;

  const mainTsx = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
`;

  const readme = `# ${project.name} — Vite + React + Tailwind Project\n\n## Quick Start\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\n## Production Build\n\`\`\`bash\nnpm run build\n\`\`\`\n`;

  return {
    filename: `${slug}-vite-project.zip`,
    files: [
      { name: 'package.json', content: pkgJson },
      { name: 'vite.config.ts', content: viteConfig },
      { name: 'index.html', content: viteIndexHtml },
      { name: 'public/robots.txt', content: robotsTxt },
      { name: 'public/sitemap.xml', content: sitemapXml },
      { name: 'src/main.tsx', content: mainTsx },
      { name: 'src/App.tsx', content: componentSource },
      { name: 'src/index.css', content: '@import "tailwindcss";\n' },
      { name: 'README.md', content: readme },
    ],
  };
}
