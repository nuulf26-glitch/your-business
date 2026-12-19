import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pages, platform, tags} from '../src/seo/metadata.js';

test('public pages share the packaged CYB JPEG', () => {
  const path = '/images/hero-business.jpg';
  const jpeg = readFileSync(new URL('../public' + path, import.meta.url));
  assert.equal(jpeg.subarray(0, 3).toString('hex'), 'ffd8ff');
  assert.equal(jpeg.subarray(-2).toString('hex'), 'ffd9');
  for (const page of Object.keys(pages)) {
    const image = tags(platform(page), true).find(([, attrs]) => attrs.property === 'og:image');
    assert.equal(image?.[1].content, 'https://getcyb.fit' + path);
  }
});
