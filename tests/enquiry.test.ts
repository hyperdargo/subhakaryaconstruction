import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanEnquiry, composeMessage, isValidEmail, isValidPhone, normalisePhone, validateEnquiry, whatsappUrl } from '../src/scripts/enquiry.ts';

const good = { name: 'Sita Rai', phone: '9851460042', email: 'sita@example.com', area: 'Kapan', work: 'Waterproofing', message: 'Roof leaks & drips' };

test('phone: accepts the ways people in Nepal write numbers', () => {
  for (const p of ['9851460042', '985-1460042', '+977 985 1460042', '009779851460042', '९८५१४६००४२', '01-4791234', '9741234567'])
    assert.equal(isValidPhone(p), true, p);
});

test('phone: rejects junk', () => {
  for (const p of ['', '12345', 'abcdefghij', '98514600421', '1851460042']) assert.equal(isValidPhone(p), false, p);
});

test('phone: strips the country code only when a full number follows', () => {
  assert.equal(normalisePhone('+977-9851460042'), '9851460042');
  assert.equal(normalisePhone('9771234567'), '9771234567');
});

test('validate: reports each missing field and passes a good enquiry', () => {
  assert.deepEqual(validateEnquiry(good), {});
  assert.deepEqual(validateEnquiry({ ...good, name: '', phone: '1', email: 'sita@', area: '' }), { name: true, phone: true, email: true, area: true });
});

test('clean: strips control characters, trims, caps length, does not mutate', () => {
  const dirty = { ...good, name: '  Sita\u0000  Rai ', message: 'x'.repeat(5000) };
  const copy = { ...dirty };
  const c = cleanEnquiry(dirty);
  assert.equal(c.name, 'Sita Rai');
  assert.equal(c.message.length, 800);
  assert.deepEqual(dirty, copy);
});

test('urls: user text cannot break out of the query string', () => {
  const text = composeMessage({ ...good, message: 'a&phone=1#x\nनमस्ते' });
  const wa = new URL(whatsappUrl('+9779851460042', text));
  assert.equal(wa.origin + wa.pathname, 'https://wa.me/9779851460042');
  assert.deepEqual([...wa.searchParams.keys()], ['text']);
  assert.equal(wa.searchParams.get('text'), text);
  assert.equal(wa.hash, '');
});

test('email: optional, but must look right when given', () => {
  for (const m of ['', 'a@b.co', 'ram.k+site@mail.example.com.np']) assert.equal(isValidEmail(m), true, m);
  for (const m of ['ram', 'ram@', '@x.com', 'a b@x.com', 'a..b@x.com', 'a@x', 'a@-x.com', '<b>@x.com']) assert.equal(isValidEmail(m), false, m);
  assert.match(composeMessage(good), /Email: sita@example\.com/);
  assert.ok(!composeMessage({ ...good, email: '' }).includes('Email'));
});

test('compose: omits the message block when empty', () => {
  assert.ok(!composeMessage({ ...good, message: '' }).endsWith('\n'));
});

test('phone: landlines outside Kathmandu and numbers abroad', () => {
  for (const p of ['021-512345', '061-551234', '+44 7700 900123', '0061 412 345 678']) assert.equal(isValidPhone(p), true, p);
  assert.equal(normalisePhone('+44 7700 900123'), '+447700900123');
  assert.equal(isValidPhone('+12'), false);
});
