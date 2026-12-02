import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Competition gate (RULES.txt §2): PNG or JPEG, at most 1 MiB, at most 1024x1024 px.
const MAX_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(message: string): never {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

const source = join(__dirname, "kitten.png");
if (!existsSync(source)) {
  fail(`source image not found: ${source}`);
}

const bytes = readFileSync(source);
if (!bytes.subarray(0, 8).equals(PNG_MAGIC)) {
  fail("source image is not a valid PNG (bad magic bytes)");
}

if (bytes.length > MAX_BYTES) {
  fail(`source image is ${bytes.length} bytes, over the 1 MiB gate`);
}

// PNG IHDR chunk: width and height are big-endian uint32 at bytes 16 and 20.
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
  fail(`source image is ${width}x${height}, over the 1024x1024 gate`);
}

mkdirSync(outputDir, { recursive: true });
const output = join(outputDir, "entry.png");
copyFileSync(source, output);

// Verify the copy landed intact before the grader reads it.
if (statSync(output).size !== bytes.length) {
  fail(`copied output size mismatch: expected ${bytes.length} bytes`);
}

console.log(`Copied kitten.png (${width}x${height}, ${bytes.length} bytes) to ${output}`);
