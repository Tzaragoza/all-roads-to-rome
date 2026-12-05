// The privacy policy states facts that come from code: keep them in step (docs/legal/*.md, src/shared/legal.ts).
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { BUG_TTL_DAYS } from '../shared/bugs';
import { LEGAL_UPDATED, PRIVACY_SUMMARY, PRIVACY_URL, TERMS_URL } from '../shared/legal';

const doc = (f: string) => readFileSync(new URL(`../../docs/legal/${f}`, import.meta.url), 'utf8');

test('privacy policy and terms agree with the code', () => {
  const [pe, pf, te, tf] = [doc('privacy.en.md'), doc('privacy.fr.md'), doc('terms.en.md'), doc('terms.fr.md')];
  expect(pe).toContain(`Bug reports: ${BUG_TTL_DAYS} days`);
  expect(pf).toContain(`Signalements de bug : ${BUG_TTL_DAYS} jours`);
  expect(PRIVACY_SUMMARY.map(([, t]) => t).join(' ')).toContain(`${BUG_TTL_DAYS} days`);
  expect(pe).toContain(`Last updated: ${LEGAL_UPDATED}`);
  expect(te).toContain(`Last updated: ${LEGAL_UPDATED}`);
  expect(te).toContain(PRIVACY_URL);
  for (const t of [pe, pf]) expect(t).toContain('Delete my data');
  expect(PRIVACY_URL).toMatch(/\/wiki\/index\/privacy$/);
  expect(TERMS_URL).toMatch(/\/wiki\/index\/terms$/);
  void tf;
});
