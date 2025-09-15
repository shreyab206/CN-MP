const socket = io();

// ===== Broadcast (Client-Server) =====
const bcInput = document.getElementById('bcInput');
const bcSend = document.getElementById('bcSend');
const bcLog = document.getElementById('bcLog');
const bcStatusDot = document.getElementById('bcStatusDot');
const bcStatusText = document.getElementById('bcStatusText');
const bcNetworkBar = document.getElementById('bcNetworkBar');
const bcConnectionInfo = document.getElementById('bcConnectionInfo');
const csDiagram = document.getElementById('csDiagram');

function updateBcStatus(connected, text) {
	bcStatusDot.className = `status-dot ${connected ? 'connected' : 'disconnected'}`;
	bcStatusText.textContent = text;
}

function showBcNetworkActivity() {
	bcNetworkBar.style.display = 'block';
	setTimeout(() => {
		bcNetworkBar.style.display = 'none';
	}, 1000);
}

function logBc(message, type = 'received') {
	const el = document.createElement('div');
	el.textContent = message;
	el.className = `message-${type}`;
	bcLog.appendChild(el);
	bcLog.scrollTop = bcLog.scrollHeight;
}

// ===== Client-Server Diagram (SVG) =====
function renderCsDiagram() {
    if (!csDiagram) return;
    csDiagram.innerHTML = '';
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    const width = csDiagram.clientWidth || 600;
    const height = csDiagram.clientHeight || 220;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    // Server at center-left; clients arranged on right semi-circle
    const serverX = width * 0.2;
    const serverY = height * 0.5;

    // Draw server
    const serverGroup = document.createElementNS(svgNS, 'g');
    serverGroup.setAttribute('transform', `translate(${serverX}, ${serverY})`);
    const serverNode = document.createElementNS(svgNS, 'rect');
    serverNode.setAttribute('x', -20);
    serverNode.setAttribute('y', -20);
    serverNode.setAttribute('rx', 6);
    serverNode.setAttribute('ry', 6);
    serverNode.setAttribute('width', 40);
    serverNode.setAttribute('height', 40);
    serverNode.setAttribute('class', 'node server');
    serverGroup.appendChild(serverNode);
    const serverLabel = document.createElementNS(svgNS, 'text');
    serverLabel.setAttribute('y', 32);
    serverLabel.setAttribute('class', 'label');
    serverLabel.textContent = 'Server';
    serverGroup.appendChild(serverLabel);
    svg.appendChild(serverGroup);

    // Create list of client placeholders (we show up to 4 visually)
    const clientAngles = [ -0.8, -0.25, 0.25, 0.8 ]; // radians approx
    const clientRadius = Math.min(width, height) * 0.35;
    const clients = clientAngles.map((ang, idx) => ({
        x: width * 0.65 + clientRadius * 0.15 * Math.cos(ang * Math.PI),
        y: height * 0.5 + clientRadius * 0.6 * Math.sin(ang * Math.PI),
        idx
    }));

    clients.forEach((c, i) => {
        const group = document.createElementNS(svgNS, 'g');
        group.setAttribute('transform', `translate(${c.x}, ${c.y})`);
        const circle = document.createElementNS(svgNS, 'circle');
        circle.setAttribute('r', 14);
        circle.setAttribute('class', 'node online');
        group.appendChild(circle);
        const label = document.createElementNS(svgNS, 'text');
        label.setAttribute('y', 28);
        label.setAttribute('class', 'label');
        label.textContent = `Client ${i+1}`;
        group.appendChild(label);
        svg.appendChild(group);

        // faint link to server
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', serverX);
        line.setAttribute('y1', serverY);
        line.setAttribute('x2', c.x);
        line.setAttribute('y2', c.y);
        line.setAttribute('class', 'link');
        svg.appendChild(line);
    });

    csDiagram.appendChild(svg);
}

function animateCsPacketClientToServer(clientIndex) {
    const svg = csDiagram?.querySelector('svg');
    if (!svg) return;
    const width = csDiagram.clientWidth || 600;
    const height = csDiagram.clientHeight || 220;
    const svgNS = 'http://www.w3.org/2000/svg';
    const serverX = width * 0.2;
    const serverY = height * 0.5;
    const clientAngles = [ -0.8, -0.25, 0.25, 0.8 ];
    const clientRadius = Math.min(width, height) * 0.35;
    const c = {
        x: width * 0.65 + clientRadius * 0.15 * Math.cos(clientAngles[clientIndex] * Math.PI),
        y: height * 0.5 + clientRadius * 0.6 * Math.sin(clientAngles[clientIndex] * Math.PI)
    };
    const packet = document.createElementNS(svgNS, 'circle');
    packet.setAttribute('r', 5);
    packet.setAttribute('class', 'packet');
    svg.appendChild(packet);
    const start = { x: c.x, y: c.y };
    const end = { x: serverX, y: serverY };
    const duration = 500;
    const t0 = performance.now();
    function step(now){
        const t = Math.min(1, (now - t0) / duration);
        const x = start.x + (end.x - start.x) * t;
        const y = start.y + (end.y - start.y) * t;
        packet.setAttribute('cx', x);
        packet.setAttribute('cy', y);
        if (t < 1) requestAnimationFrame(step); else setTimeout(() => packet.remove(), 50);
    }
    requestAnimationFrame(step);
}

function animateCsPacketServerToClients(excludeClientIndex) {
    const svg = csDiagram?.querySelector('svg');
    if (!svg) return;
    const width = csDiagram.clientWidth || 600;
    const height = csDiagram.clientHeight || 220;
    const svgNS = 'http://www.w3.org/2000/svg';
    const serverX = width * 0.2;
    const serverY = height * 0.5;
    const clientAngles = [ -0.8, -0.25, 0.25, 0.8 ];
    const clientRadius = Math.min(width, height) * 0.35;
    const clients = clientAngles.map((ang) => ({
        x: width * 0.65 + clientRadius * 0.15 * Math.cos(ang * Math.PI),
        y: height * 0.5 + clientRadius * 0.6 * Math.sin(ang * Math.PI)
    }));
    clients.forEach((c, idx) => {
        if (idx === excludeClientIndex) return;
        const packet = document.createElementNS(svgNS, 'circle');
        packet.setAttribute('r', 5);
        packet.setAttribute('class', 'packet');
        svg.appendChild(packet);
        const start = { x: serverX, y: serverY };
        const end = { x: c.x, y: c.y };
        const duration = 500 + idx * 40;
        const t0 = performance.now();
        function step(now){
            const t = Math.min(1, (now - t0) / duration);
            const x = start.x + (end.x - start.x) * t;
            const y = start.y + (end.y - start.y) * t;
            packet.setAttribute('cx', x);
            packet.setAttribute('cy', y);
            if (t < 1) requestAnimationFrame(step); else setTimeout(() => packet.remove(), 50);
        }
        requestAnimationFrame(step);
    });
}

// Socket.IO connection status
socket.on('connect', () => {
	updateBcStatus(true, 'Connected to server');
	bcConnectionInfo.textContent = `Socket.IO connected (ID: ${socket.id.slice(0, 8)})`;
	renderCsDiagram();
});

socket.on('disconnect', () => {
	updateBcStatus(false, 'Disconnected from server');
	bcConnectionInfo.textContent = 'Socket.IO disconnected';
});

if (bcSend) {
	bcSend.addEventListener('click', () => {
		const text = bcInput.value.trim();
		if (!text) return;
		
		// Show network activity
		showBcNetworkActivity();
		renderCsDiagram();
		// Pick a pseudo client index for the sender based on socket id
		const idx = (parseInt((socket.id || '0').replace(/\D/g, '').slice(-2) || '0', 10) % 4);
		animateCsPacketClientToServer(idx);
		
		// Send to server - this will be relayed to OTHER clients only
		socket.emit('broadcast:message', text);
		
		// Show sender's message locally (not echoed back from server)
		logBc(`You (broadcast): ${text}`, 'sent');
		bcInput.value = '';
		bcInput.focus();
	});
}

socket.on('broadcast:message', (payload) => {
	// Show network activity for received messages
	showBcNetworkActivity();
	renderCsDiagram();
	// Animate server → clients, exclude an arbitrary client based on sender id mapping
	const senderIdx = (parseInt((payload.from || '').replace(/\D/g, '').slice(-2) || '0', 10) % 4);
	animateCsPacketServerToClients(senderIdx);
	
	// This message came from another client via the server
	// The sender's own message is NOT echoed back from the server
	logBc(`${payload.from}: ${payload.text}`, 'received');
});

// ===== Peer-to-Peer Network Simulation =====
const targetPeerSelect = document.getElementById('targetPeer');
const p2pInput = document.getElementById('p2pInput');
const p2pSend = document.getElementById('p2pSend');
const p2pLog = document.getElementById('p2pLog');
const p2pStatusDot = document.getElementById('p2pStatusDot');
const p2pStatusText = document.getElementById('p2pStatusText');
const p2pNetworkBar = document.getElementById('p2pNetworkBar');
const p2pConnectionInfo = document.getElementById('p2pConnectionInfo');
const peerGrid = document.getElementById('peerGrid');
const p2pDiagram = document.getElementById('p2pDiagram');

// Simulated 5-computer network
const computers = [
	{ ip: '192.168.1.10', name: 'PC-1', status: 'offline' },
	{ ip: '192.168.1.11', name: 'PC-2', status: 'offline' },
	{ ip: '192.168.1.12', name: 'PC-3', status: 'offline' },
	{ ip: '192.168.1.13', name: 'PC-4', status: 'offline' },
	{ ip: '192.168.1.14', name: 'PC-5', status: 'offline' }
];

let currentComputer = null;
let messageHistory = {};

function updateP2pStatus(connected, text) {
	p2pStatusDot.className = `status-dot ${connected ? 'connected' : 'disconnected'}`;
	p2pStatusText.textContent = text;
}

function showP2pNetworkActivity() {
	p2pNetworkBar.style.display = 'block';
	setTimeout(() => {
		p2pNetworkBar.style.display = 'none';
	}, 1000);
}

function logP2p(message, type = 'info') {
	const el = document.createElement('div');
	el.textContent = message;
	el.className = `message-${type}`;
	p2pLog.appendChild(el);
	p2pLog.scrollTop = p2pLog.scrollHeight;
}

function updatePeerNode(ip, status, isCurrent = false) {
	const node = peerGrid.querySelector(`[data-ip="${ip}"]`);
	if (node) {
		node.className = `peer-node ${status === 'online' ? 'active' : ''} ${isCurrent ? 'current' : ''}`;
		const statusEl = node.querySelector('.peer-status');
		statusEl.textContent = isCurrent ? 'This PC' : (status === 'online' ? 'Online' : 'Offline');
	}
}

// ===== P2P Diagram (SVG) =====
function renderP2pDiagram() {
    if (!p2pDiagram) return;
    p2pDiagram.innerHTML = '';
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    const width = p2pDiagram.clientWidth || 600;
    const height = p2pDiagram.clientHeight || 220;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    // Layout nodes in a circle
    const radius = Math.min(width, height) / 2 - 30;
    const centerX = width / 2;
    const centerY = height / 2;

    // Compute positions
    const positions = computers.map((comp, idx) => {
        const angle = (2 * Math.PI * idx) / computers.length - Math.PI / 2;
        return {
            ip: comp.ip,
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle),
        };
    });

    // Draw links (faint network)
    positions.forEach((a, i) => {
        positions.forEach((b, j) => {
            if (i >= j) return;
            const line = document.createElementNS(svgNS, 'line');
            line.setAttribute('x1', a.x);
            line.setAttribute('y1', a.y);
            line.setAttribute('x2', b.x);
            line.setAttribute('y2', b.y);
            line.setAttribute('class', 'link');
            svg.appendChild(line);
        });
    });

    // Draw nodes
    positions.forEach((pos) => {
        const comp = computers.find(c => c.ip === pos.ip);
        const group = document.createElementNS(svgNS, 'g');
        group.setAttribute('transform', `translate(${pos.x}, ${pos.y})`);

        const circle = document.createElementNS(svgNS, 'circle');
        circle.setAttribute('r', 16);
        circle.setAttribute('class', `node ${comp.status} ${currentComputer && comp.ip === currentComputer.ip ? 'current' : ''}`);
        group.appendChild(circle);

        const label = document.createElementNS(svgNS, 'text');
        label.setAttribute('y', 30);
        label.setAttribute('class', 'label');
        label.textContent = `${comp.name}\n${comp.ip}`;
        // Use two <tspan>s for line break
        label.textContent = '';
        const t1 = document.createElementNS(svgNS, 'tspan');
        t1.setAttribute('x', '0');
        t1.setAttribute('dy', '0');
        t1.textContent = comp.name;
        const t2 = document.createElementNS(svgNS, 'tspan');
        t2.setAttribute('x', '0');
        t2.setAttribute('dy', '12');
        t2.textContent = comp.ip;
        label.appendChild(t1);
        label.appendChild(t2);
        group.appendChild(label);

        svg.appendChild(group);
    });

    p2pDiagram.appendChild(svg);
}

function animateP2pPacket(fromIp, toIp) {
    if (!p2pDiagram) return;
    const svg = p2pDiagram.querySelector('svg');
    if (!svg) return;
    const width = p2pDiagram.clientWidth || 600;
    const height = p2pDiagram.clientHeight || 220;
    const svgNS = 'http://www.w3.org/2000/svg';

    const radius = Math.min(width, height) / 2 - 30;
    const centerX = width / 2;
    const centerY = height / 2;
    const positions = computers.map((comp, idx) => {
        const angle = (2 * Math.PI * idx) / computers.length - Math.PI / 2;
        return {
            ip: comp.ip,
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle),
        };
    });
    const from = positions.find(p => p.ip === fromIp);
    const to = positions.find(p => p.ip === toIp);
    if (!from || !to) return;

    const packet = document.createElementNS(svgNS, 'circle');
    packet.setAttribute('r', 5);
    packet.setAttribute('class', 'packet');
    svg.appendChild(packet);

    const start = { x: from.x, y: from.y };
    const end = { x: to.x, y: to.y };
    const duration = 700; // ms
    const startTime = performance.now();

    function step(now) {
        const t = Math.min(1, (now - startTime) / duration);
        const x = start.x + (end.x - start.x) * t;
        const y = start.y + (end.y - start.y) * t;
        packet.setAttribute('cx', x);
        packet.setAttribute('cy', y);
        if (t < 1) {
            requestAnimationFrame(step);
        } else {
            // Fade out and remove
            packet.style.transition = 'opacity 200ms ease-out';
            packet.style.opacity = '0';
            setTimeout(() => packet.remove(), 220);
        }
    }
    requestAnimationFrame(step);
}

function selectComputer() {
	// Simulate selecting a computer (in real scenario, this would be your actual IP)
	const availableComputers = computers.filter(c => c.ip !== currentComputer?.ip);
	const selected = availableComputers[Math.floor(Math.random() * availableComputers.length)];
	
	currentComputer = selected;
	currentComputer.status = 'online';
	
	// Update UI
	updateP2pStatus(true, `Connected as ${currentComputer.name}`);
	p2pConnectionInfo.textContent = `Your computer: ${currentComputer.name} (${currentComputer.ip})`;
	
	// Update peer grid
	computers.forEach(comp => {
		updatePeerNode(comp.ip, comp.status, comp.ip === currentComputer.ip);
	});

	// Render diagram after picking current computer
	renderP2pDiagram();
	
	// Simulate other computers coming online
	setTimeout(() => {
		computers.forEach(comp => {
			if (comp.ip !== currentComputer.ip && Math.random() > 0.3) {
				comp.status = 'online';
				updatePeerNode(comp.ip, 'online');
			}
		});
		renderP2pDiagram();
	}, 1000);
	
	logP2p(`Connected as ${currentComputer.name} (${currentComputer.ip})`, 'info');
}

// Initialize computer selection
if (targetPeerSelect) {
	// Simulate selecting a computer on page load
	setTimeout(selectComputer, 500);
	
	targetPeerSelect.addEventListener('change', () => {
		const selectedIP = targetPeerSelect.value;
		if (selectedIP) {
			const targetComputer = computers.find(c => c.ip === selectedIP);
			if (targetComputer) {
				logP2p(`Selected target: ${targetComputer.name} (${selectedIP})`, 'info');
			}
		}
	});
}

if (p2pSend) {
	p2pSend.addEventListener('click', () => {
		const targetIP = targetPeerSelect.value;
		const text = p2pInput.value.trim();
		
		if (!targetIP) {
			logP2p('Please select a target computer', 'info');
			return;
		}
		
		if (!text) {
			logP2p('Please enter a message', 'info');
			return;
		}
		
		if (!currentComputer) {
			logP2p('Please wait for computer to connect', 'info');
			return;
		}
		
		const targetComputer = computers.find(c => c.ip === targetIP);
		if (!targetComputer) {
			logP2p('Target computer not found', 'info');
			return;
		}
		
		// Simulate direct P2P communication
		showP2pNetworkActivity();
		
		// Log the direct message
		logP2p(`[${currentComputer.ip}] → [${targetIP}]: ${text}`, 'sent');
		animateP2pPacket(currentComputer.ip, targetIP);
		
		// Simulate response from target computer (in real P2P, this would be actual network communication)
		setTimeout(() => {
			if (targetComputer.status === 'online') {
				showP2pNetworkActivity();
				animateP2pPacket(targetIP, currentComputer.ip);
				const responses = [
					'Message received successfully',
					'Thanks for the message',
					'Direct P2P communication working',
					'No server involved in this transmission'
				];
				const response = responses[Math.floor(Math.random() * responses.length)];
				logP2p(`[${targetIP}] → [${currentComputer.ip}]: ${response}`, 'received');
			} else {
				logP2p(`[${targetIP}]: Computer offline - message not delivered`, 'info');
			}
		}, 800 + Math.random() * 400);
		
		p2pInput.value = '';
		p2pInput.focus();
	});
}

// Simulate network events
setInterval(() => {
	if (currentComputer) {
		// Randomly change computer statuses
		computers.forEach(comp => {
			if (comp.ip !== currentComputer.ip && Math.random() > 0.95) {
				comp.status = comp.status === 'online' ? 'offline' : 'online';
				updatePeerNode(comp.ip, comp.status);
				logP2p(`${comp.name} (${comp.ip}) ${comp.status}`, 'info');
			}
		});
	}
}, 5000);
