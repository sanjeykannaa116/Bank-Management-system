'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { deviceOf, assessLogin, isSuspicious } = require('../src/services/loginRisk');

const chromeWin = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36';
const ffLinux = 'Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0';
const now = Date.parse('2026-12-04T12:00:00Z');
const ok = (ip, device, mins = 600) => ({ success: true, ip, device, createdAt: new Date(now - mins * 60000) });
const fail = (mins) => ({ success: false, ip: '9.9.9.9', device: 'x', createdAt: new Date(now - mins * 60000) });

test('deviceOf extracts browser and OS family', () => {
  assert.equal(deviceOf(chromeWin), 'Chrome/Windows');
  assert.equal(deviceOf(ffLinux), 'Firefox/Linux');
  assert.equal(deviceOf(undefined), 'other/other');
});

test('first-ever login is not suspicious', () => {
  assert.deepEqual(assessLogin({ ip: '1.1.1.1', device: 'Chrome/Windows' }, [], now), []);
});

test('known ip + device is normal; a single new signal is not suspicious', () => {
  const h = [ok('1.1.1.1', 'Chrome/Windows')];
  assert.deepEqual(assessLogin({ ip: '1.1.1.1', device: 'Chrome/Windows' }, h, now), []);
  const r = assessLogin({ ip: '2.2.2.2', device: 'Chrome/Windows' }, h, now);
  assert.deepEqual(r, ['NEW_IP']);
  assert.equal(isSuspicious(r), false);
});

test('new ip + new device, or new ip after recent failures, is suspicious', () => {
  const h = [ok('1.1.1.1', 'Chrome/Windows')];
  assert.equal(isSuspicious(assessLogin({ ip: '2.2.2.2', device: 'Firefox/Linux' }, h, now)), true);
  const withFails = [fail(5), fail(10), fail(20), ...h];
  assert.deepEqual(assessLogin({ ip: '2.2.2.2', device: 'Chrome/Windows' }, withFails, now), ['NEW_IP', 'RECENT_FAILURES']);
  const oldFails = [fail(120), fail(130), fail(140), ...h];
  assert.deepEqual(assessLogin({ ip: '2.2.2.2', device: 'Chrome/Windows' }, oldFails, now), ['NEW_IP']);
});
