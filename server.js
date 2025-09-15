const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// --- Broadcast (Client-Server) via Socket.IO ---
// Basic room called 'broadcast' to relay messages via server
io.on('connection', (socket) => {
	// Join default broadcast room
	socket.join('broadcast');

	socket.on('broadcast:message', (msg) => {
		// Relay to all except sender to illustrate server-mediated messaging
		socket.to('broadcast').emit('broadcast:message', { from: socket.id.slice(0, 6), text: msg });
	});

	// --- WebRTC signaling for Peer-to-Peer demo ---
	// Simple 2-peer room logic
	socket.on('p2p:join', (roomId) => {
		const room = io.sockets.adapter.rooms.get(roomId) || new Set();
		if (room.size >= 2) {
			socket.emit('p2p:full');
			return;
		}
		socket.join(roomId);
		socket.emit('p2p:joined', { id: socket.id });
		socket.to(roomId).emit('p2p:peer-joined', { id: socket.id });
	});

	socket.on('p2p:signal', ({ roomId, data }) => {
		// Broadcast signaling data to other peer in the room
		socket.to(roomId).emit('p2p:signal', { from: socket.id, data });
	});

	socket.on('disconnect', () => {
		// No-op; UI will reflect disconnects on errors
	});
});

server.listen(PORT, () => {
	console.log(`Server running on http://localhost:${PORT}`);
});
