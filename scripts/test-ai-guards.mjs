import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const targetBase = path.resolve(process.cwd(), 'src', specifier.slice(2));
      for (const ext of ['', '.ts', '.tsx', '/index.ts']) {
        const candidate = targetBase + ext;
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { shortCircuit: true, url: pathToFileURL(candidate).href };
        }
      }
    }
    if (context.parentURL && specifier.startsWith('.')) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const targetBase = path.resolve(parentDir, specifier);
      for (const ext of ['', '.ts', '.tsx', '/index.ts']) {
        const candidate = targetBase + ext;
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { shortCircuit: true, url: pathToFileURL(candidate).href };
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const { validateStudentMessage, validateImageAttachment } = await import('../src/lib/ai/rate-limit.ts');
const { getGeminiConfig, isGeminiConfigured, checkYouTubePublicAvailability } = await import('../src/lib/ai/gemini-service.ts');
const { getMissingGeminiKeyMessage } = await import('../src/lib/ai/grounding.ts');

async function main() {
  console.log('=== 1. Message Validation Tests ===');
  const emptyCheck = validateStudentMessage('   ');
  const longCheck = validateStudentMessage('x'.repeat(2500));
  const validCheck = validateStudentMessage('Why is (-3/4) left of 0?');
  console.log('Empty message:', emptyCheck);
  console.log('Too-long message:', { valid: longCheck.valid, errorCode: longCheck.errorCode });
  console.log('Valid message:', validCheck);
  if (emptyCheck.valid || longCheck.valid || !validCheck.valid) {
    throw new Error('Message validation test failed');
  }

  console.log('\n=== 2. Image Attachment Validation Tests ===');
  const validPngB64 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]).toString('base64');
  const spoofedPngB64 = Buffer.from('NOT_A_PNG_SCRIPT', 'utf8').toString('base64');

  const pngPass = validateImageAttachment({
    fileName: 'homework.png',
    mimeType: 'image/png',
    dataBase64: validPngB64,
    sizeBytes: 10,
  });
  const pngSpoof = validateImageAttachment({
    fileName: 'fake.png',
    mimeType: 'image/png',
    dataBase64: spoofedPngB64,
    sizeBytes: 16,
  });
  const svgReject = validateImageAttachment({
    fileName: 'xss.svg',
    mimeType: 'image/svg+xml',
    dataBase64: Buffer.from('<svg></svg>').toString('base64'),
    sizeBytes: 11,
  });

  console.log('Valid PNG magic bytes:', pngPass.valid);
  console.log('Spoofed PNG rejected:', !pngSpoof.valid, pngSpoof.error);
  console.log('SVG upload rejected:', !svgReject.valid, svgReject.error);
  if (!pngPass.valid || pngSpoof.valid || svgReject.valid) {
    throw new Error('Attachment validation test failed');
  }

  console.log('\n=== 3. Missing Gemini Key Behavior ===');
  const cfg = getGeminiConfig();
  console.log('Configured:', isGeminiConfigured(), 'Config:', cfg);
  console.log('Missing key message:', getMissingGeminiKeyMessage());

  console.log('\n=== 4. Inaccessible YouTube URL Guard ===');
  const badYt = await checkYouTubePublicAvailability('https://www.youtube.com/watch?v=invalid0000');
  console.log('Inaccessible YouTube check:', badYt);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
