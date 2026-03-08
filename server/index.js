const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());

// Static frontend
app.use(express.static(path.join(__dirname, '../listener-app/dist')));

// ✅ SPA fallback (FIXED — no '*' crash)
app.get(/.*/, (req, res) => {
    res.sendFile(path.join(__dirname, '../listener-app/dist/index.html'));
});

const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: "*" } // Dev only
});

// Room state
let broadcasterId = null;
let listeners = new Set();

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Broadcaster register
    socket.on('broadcaster', () => {
        broadcasterId = socket.id;
        socket.broadcast.emit('broadcaster');
        console.log("Broadcaster registered:", broadcasterId);
    });

    // Listener join
    socket.on('watcher', () => {
        if (!broadcasterId) {
            socket.emit('no-broadcaster');
            return;
        }

        listeners.add(socket.id);

        io.to(broadcasterId).emit('watcher', socket.id);
        io.to(broadcasterId).emit('listener-count', listeners.size);

        console.log(`Watcher joined: ${socket.id} | Total: ${listeners.size}`);
    });

    // WebRTC signaling relay
    socket.on('offer', (id, message) => {
        io.to(id).emit('offer', socket.id, message);
    });

    socket.on('answer', (id, message) => {
        io.to(id).emit('answer', socket.id, message);
    });

    socket.on('candidate', (id, message) => {
        io.to(id).emit('candidate', socket.id, message);
    });

    // Disconnect handling
    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);

        if (socket.id === broadcasterId) {
            socket.broadcast.emit('broadcaster-left');
            broadcasterId = null;
            listeners.clear();
            console.log("Broadcaster left — cleared listeners");
        } else {
            if (listeners.has(socket.id)) {
                listeners.delete(socket.id);

                if (broadcasterId) {
                    io.to(broadcasterId).emit('disconnectPeer', socket.id);
                    io.to(broadcasterId).emit('listener-count', listeners.size);
                }

                console.log(`Watcher left: ${socket.id} | Total: ${listeners.size}`);
            }
        }
    });
});

server.listen(4000, "0.0.0.0", () => {
    console.log("Server running on port 4000");
});
