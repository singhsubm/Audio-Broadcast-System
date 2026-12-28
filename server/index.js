const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const {
  canRegisterBroadcaster,
  canJoinAsListener,
  canRelayOffer,
  canRelayAnswer,
  canRelayCandidate
} = require('./signalingPolicy');

const app = express();
app.use(cors());

// Static frontend
app.use(express.static(path.join(__dirname, '../listener-app/dist')));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'silent-disco-signaling' });
});

// SPA fallback
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, '../listener-app/dist/index.html'));
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' } // Development only; see README security notes.
});

let broadcasterId = null;
const listeners = new Set();

function rejectSignal(socket, event) {
  socket.emit('signaling-error', {
    event,
    error: 'Socket is not authorized for this signaling action.'
  });
}

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('broadcaster', () => {
    if (!canRegisterBroadcaster(broadcasterId, socket.id)) {
      socket.emit('broadcaster-unavailable');
      return;
    }

    broadcasterId = socket.id;
    socket.broadcast.emit('broadcaster');
    console.log('Broadcaster registered:', broadcasterId);
  });

  socket.on('watcher', () => {
    if (!canJoinAsListener(broadcasterId, socket.id)) {
      socket.emit('no-broadcaster');
      return;
    }

    listeners.add(socket.id);
    io.to(broadcasterId).emit('watcher', socket.id);
    io.to(broadcasterId).emit('listener-count', listeners.size);
  });

  socket.on('offer', (targetId, description) => {
    if (!canRelayOffer(socket.id, targetId, broadcasterId, listeners)) {
      rejectSignal(socket, 'offer');
      return;
    }
    io.to(targetId).emit('offer', socket.id, description);
  });

  socket.on('answer', (targetId, description) => {
    if (!canRelayAnswer(socket.id, targetId, broadcasterId, listeners)) {
      rejectSignal(socket, 'answer');
      return;
    }
    io.to(targetId).emit('answer', socket.id, description);
  });

  socket.on('candidate', (targetId, candidate) => {
    if (!canRelayCandidate(socket.id, targetId, broadcasterId, listeners)) {
      rejectSignal(socket, 'candidate');
      return;
    }
    io.to(targetId).emit('candidate', socket.id, candidate);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);

    if (socket.id === broadcasterId) {
      socket.broadcast.emit('broadcaster-left');
      broadcasterId = null;
      listeners.clear();
      console.log('Broadcaster left; listener state cleared.');
      return;
    }

    if (listeners.delete(socket.id) && broadcasterId) {
      io.to(broadcasterId).emit('disconnectPeer', socket.id);
      io.to(broadcasterId).emit('listener-count', listeners.size);
    }
  });
});

const PORT = Number(process.env.PORT) || 4000;
server.listen(PORT, '0.0.0.0', () => {
  console.log('Server running on port', PORT);
});
