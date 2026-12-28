const test = require('node:test');
const assert = require('node:assert/strict');
const {
  canRegisterBroadcaster,
  canJoinAsListener,
  canRelayOffer,
  canRelayAnswer,
  canRelayCandidate
} = require('../signalingPolicy');

const broadcaster = 'broadcaster-1';
const listener = 'listener-1';
const listeners = new Set([listener]);

test('allows the first broadcaster and rejects a second broadcaster', () => {
  assert.equal(canRegisterBroadcaster(null, broadcaster), true);
  assert.equal(canRegisterBroadcaster(broadcaster, broadcaster), true);
  assert.equal(canRegisterBroadcaster(broadcaster, 'attacker'), false);
});

test('allows a different socket to join only when a broadcaster is active', () => {
  assert.equal(canJoinAsListener(broadcaster, listener), true);
  assert.equal(canJoinAsListener(null, listener), false);
  assert.equal(canJoinAsListener(broadcaster, broadcaster), false);
});

test('only the active broadcaster can offer to a registered listener', () => {
  assert.equal(canRelayOffer(broadcaster, listener, broadcaster, listeners), true);
  assert.equal(canRelayOffer('attacker', listener, broadcaster, listeners), false);
  assert.equal(canRelayOffer(broadcaster, 'unknown-listener', broadcaster, listeners), false);
});

test('only a registered listener can answer the active broadcaster', () => {
  assert.equal(canRelayAnswer(listener, broadcaster, broadcaster, listeners), true);
  assert.equal(canRelayAnswer('attacker', broadcaster, broadcaster, listeners), false);
  assert.equal(canRelayAnswer(listener, 'other-socket', broadcaster, listeners), false);
});

test('ICE candidates can flow in either direction only within the active session', () => {
  assert.equal(canRelayCandidate(broadcaster, listener, broadcaster, listeners), true);
  assert.equal(canRelayCandidate(listener, broadcaster, broadcaster, listeners), true);
  assert.equal(canRelayCandidate('attacker', listener, broadcaster, listeners), false);
  assert.equal(canRelayCandidate(listener, 'attacker', broadcaster, listeners), false);
});
