function canRegisterBroadcaster(currentBroadcasterId, candidateId) {
  return !currentBroadcasterId || currentBroadcasterId === candidateId;
}

function canJoinAsListener(broadcasterId, candidateId) {
  return Boolean(broadcasterId) && broadcasterId !== candidateId;
}

function canRelayOffer(senderId, targetId, broadcasterId, listenerIds) {
  return senderId === broadcasterId && listenerIds.has(targetId);
}

function canRelayAnswer(senderId, targetId, broadcasterId, listenerIds) {
  return listenerIds.has(senderId) && targetId === broadcasterId;
}

function canRelayCandidate(senderId, targetId, broadcasterId, listenerIds) {
  return canRelayOffer(senderId, targetId, broadcasterId, listenerIds) ||
    canRelayAnswer(senderId, targetId, broadcasterId, listenerIds);
}

module.exports = {
  canRegisterBroadcaster,
  canJoinAsListener,
  canRelayOffer,
  canRelayAnswer,
  canRelayCandidate
};
