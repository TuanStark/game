import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../../dist');
const FALLBACK_DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT ?? 3001);
const clients = new Map();
const rooms = new Map();
const queues = new Map(); // key = `${sport}:${mode}`
function randomId() {
    return Math.random().toString(36).slice(2, 10);
}
function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return rooms.has(code) ? generateRoomCode() : code;
}
function send(ws, msg) {
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(msg));
    }
}
function broadcastRoom(room, msg, excludeId) {
    for (const m of room.members) {
        if (excludeId && m.client.id === excludeId)
            continue;
        send(m.client.ws, msg);
    }
}
function toRoomMembers(room) {
    return room.members.map((m) => ({
        ...(m.client.playerInfo),
        id: m.client.id,
        slotIndex: m.slotIndex,
        team: m.team,
        isHost: m.isHost
    }));
}
function emitRoomState(room) {
    broadcastRoom(room, {
        type: 'room_state',
        code: room.code,
        sport: room.sport,
        mode: room.mode,
        venue: room.venue,
        targetScore: room.targetScore,
        members: toRoomMembers(room),
        inMatch: room.inMatch
    });
}
function removeFromQueue(client) {
    if (!client.queueKey)
        return;
    const q = queues.get(client.queueKey);
    if (q) {
        const idx = q.indexOf(client);
        if (idx >= 0)
            q.splice(idx, 1);
    }
    client.queueKey = null;
}
function leaveCurrentRoom(client) {
    if (!client.roomCode)
        return;
    const room = rooms.get(client.roomCode);
    client.roomCode = null;
    if (!room)
        return;
    const idx = room.members.findIndex((m) => m.client.id === client.id);
    if (idx >= 0) {
        const leaverName = client.playerInfo?.name ?? 'Người chơi';
        room.members.splice(idx, 1);
        if (room.members.length === 0) {
            rooms.delete(room.code);
            return;
        }
        // Re-assign host if host left
        if (!room.members.some((m) => m.isHost)) {
            room.members[0].isHost = true;
        }
        if (room.inMatch) {
            broadcastRoom(room, { type: 'peer_left', name: leaverName });
            room.inMatch = false;
        }
        emitRoomState(room);
    }
}
function startRoomMatch(room) {
    room.inMatch = true;
    const members = toRoomMembers(room);
    const windX = room.venue === 'blossom_gym' ? 0 : (Math.random() < 0.5 ? -1 : 1) * 0.85;
    for (const m of room.members) {
        send(m.client.ws, {
            type: 'match_start',
            code: room.code,
            sport: room.sport,
            mode: room.mode,
            venue: room.venue,
            targetScore: room.targetScore,
            windX,
            members,
            yourId: m.client.id
        });
    }
}
function handleMessage(client, raw) {
    let msg;
    try {
        msg = JSON.parse(raw);
    }
    catch {
        return;
    }
    if (msg.type === 'quick_match') {
        leaveCurrentRoom(client);
        removeFromQueue(client);
        client.playerInfo = msg.player;
        const key = `${msg.sport}:${msg.mode}`;
        client.queueKey = key;
        const q = queues.get(key) ?? [];
        q.push(client);
        queues.set(key, q);
        const needed = msg.mode === '2v2' ? 4 : 2;
        if (q.length >= needed) {
            const matched = q.splice(0, needed);
            const code = generateRoomCode();
            const room = {
                code,
                sport: msg.sport,
                mode: msg.mode,
                venue: 'blossom_gym',
                targetScore: 11,
                inMatch: false,
                members: matched.map((c, idx) => {
                    c.queueKey = null;
                    c.roomCode = code;
                    const team = idx % 2 === 0 ? 'A' : 'B';
                    return { client: c, slotIndex: idx, team, isHost: idx === 0 };
                })
            };
            rooms.set(code, room);
            startRoomMatch(room);
        }
        else {
            send(client.ws, { type: 'queued', position: q.length });
        }
        return;
    }
    if (msg.type === 'cancel_queue') {
        removeFromQueue(client);
        return;
    }
    if (msg.type === 'create_room') {
        removeFromQueue(client);
        leaveCurrentRoom(client);
        client.playerInfo = msg.player;
        const code = generateRoomCode();
        client.roomCode = code;
        const room = {
            code,
            sport: msg.sport,
            mode: msg.mode,
            venue: msg.venue,
            targetScore: msg.targetScore,
            inMatch: false,
            members: [{ client, slotIndex: 0, team: 'A', isHost: true }]
        };
        rooms.set(code, room);
        emitRoomState(room);
        return;
    }
    if (msg.type === 'join_room') {
        removeFromQueue(client);
        leaveCurrentRoom(client);
        const code = msg.code.trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
            send(client.ws, { type: 'error', message: `Không tìm thấy phòng "${code}".` });
            return;
        }
        const maxCap = room.mode === '2v2' ? 4 : 2;
        if (room.members.length >= maxCap) {
            send(client.ws, { type: 'error', message: `Phòng "${code}" đã đủ người.` });
            return;
        }
        if (room.inMatch) {
            send(client.ws, { type: 'error', message: `Phòng "${code}" đang thi đấu.` });
            return;
        }
        client.playerInfo = msg.player;
        client.roomCode = code;
        const usedSlots = new Set(room.members.map((m) => m.slotIndex));
        let slot = 0;
        while (usedSlots.has(slot))
            slot += 1;
        const team = slot % 2 === 0 ? 'A' : 'B';
        room.members.push({ client, slotIndex: slot, team, isHost: false });
        emitRoomState(room);
        return;
    }
    if (msg.type === 'leave_room') {
        leaveCurrentRoom(client);
        return;
    }
    if (!client.roomCode)
        return;
    const room = rooms.get(client.roomCode);
    if (!room)
        return;
    const senderMember = room.members.find((m) => m.client.id === client.id);
    if (!senderMember)
        return;
    if (msg.type === 'room_chat') {
        const clean = msg.text.trim().slice(0, 140);
        if (!clean)
            return;
        broadcastRoom(room, {
            type: 'room_chat',
            senderName: client.playerInfo?.name ?? 'Bạn',
            text: clean
        });
    }
    else if (msg.type === 'start_room') {
        if (!senderMember.isHost)
            return;
        if (room.members.length < 2) {
            send(client.ws, { type: 'error', message: 'Cần ít nhất 2 người chơi để bắt đầu.' });
            return;
        }
        startRoomMatch(room);
    }
    else if (msg.type === 'state_sync') {
        broadcastRoom(room, {
            type: 'peer_state',
            slotIndex: senderMember.slotIndex,
            x: msg.x,
            z: msg.z,
            jumpY: msg.jumpY,
            diving: msg.diving,
            speed: msg.speed
        }, client.id);
    }
    else if (msg.type === 'shot') {
        broadcastRoom(room, {
            type: 'peer_shot',
            fromSlot: senderMember.slotIndex,
            payload: msg.payload
        }, client.id);
    }
    else if (msg.type === 'point_award') {
        if (!senderMember.isHost)
            return;
        broadcastRoom(room, {
            type: 'point_sync',
            scoreA: msg.scoreA,
            scoreB: msg.scoreB,
            nextServerTeam: msg.nextServerTeam,
            reason: msg.reason
        });
    }
    else if (msg.type === 'emote') {
        broadcastRoom(room, {
            type: 'peer_emote',
            slotIndex: senderMember.slotIndex,
            emoteId: msg.emoteId
        }, client.id);
    }
}
// Serve static frontend in Production from dist/
const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.json': 'application/json'
};
const staticRoot = fs.existsSync(DIST_DIR)
    ? DIST_DIR
    : fs.existsSync(FALLBACK_DIST_DIR)
        ? FALLBACK_DIST_DIR
        : null;
const httpServer = http.createServer((req, res) => {
    if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, rooms: rooms.size, clients: clients.size }));
        return;
    }
    if (!staticRoot) {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('PicklePop! WebSocket Server running. Run "npm run build" to serve static frontend.');
        return;
    }
    const reqPath = (req.url ?? '/').split('?')[0];
    let filePath = path.join(staticRoot, reqPath === '/' ? 'index.html' : reqPath);
    if (!filePath.startsWith(staticRoot) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(staticRoot, 'index.html');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
});
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
wss.on('connection', (ws) => {
    const client = {
        id: randomId(),
        ws,
        roomCode: null,
        queueKey: null,
        playerInfo: null
    };
    clients.set(client.id, client);
    send(ws, { type: 'connected', clientId: client.id });
    ws.on('message', (data) => {
        handleMessage(client, String(data));
    });
    ws.on('close', () => {
        removeFromQueue(client);
        leaveCurrentRoom(client);
        clients.delete(client.id);
    });
});
httpServer.listen(PORT, () => {
    console.log(`[PicklePop Server] Listening on http://localhost:${PORT} (WS: /ws)`);
});
