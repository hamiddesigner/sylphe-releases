// node feed.mjs <folder> <file name> <version>: a stand-in for GitHub's "latest release" answer, served
// from 127.0.0.1:8099 — feed.json names the file with its real size and SHA-256, tampered.json names a
// newer version whose checksum doesn't match.
import fs from 'node:fs';
import crypto from 'node:crypto';
const [dir, name, version] = process.argv.slice(2);
const body = fs.readFileSync(`${dir}/${name}`);
const rel = (tag, sha) => ({ tag_name: tag, assets: [{ name, size: body.length, digest: `sha256:${sha}`, browser_download_url: `http://127.0.0.1:8099/${name}` }] });
fs.writeFileSync(`${dir}/feed.json`, JSON.stringify(rel(`v${version}`, crypto.createHash('sha256').update(body).digest('hex'))));
const [a, b, c] = version.split('.').map(Number);
fs.writeFileSync(`${dir}/tampered.json`, JSON.stringify(rel(`v${a}.${b}.${c + 1}`, '0'.repeat(64))));
console.log(`feed: ${name} ${version}, ${body.length} bytes`);
