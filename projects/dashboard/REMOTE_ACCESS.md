# Remote Access Guide

## Option 1: Network/LAN Access (Easiest)

If your local machine is on the same network as the server:

### 1. Start dashboard in network mode:
```bash
cd ~/.openclaw/workspace/projects/dashboard
./start-dashboard.sh network
```

### 2. Open browser directly:
```
http://192.168.x.x:3000   (use the IP shown in output)
```

---

## Option 2: SSH Tunnel (Secure, works across networks)

### 1. On the server, start the dashboard:
```bash
cd ~/.openclaw/workspace/projects/dashboard
./start-dashboard.sh remote
```

### 2. On your local machine, create SSH tunnel:
```bash
ssh -L 3000:localhost:3000 -L 3001:localhost:3001 user@your-server-ip
```

Keep this terminal open.

### 3. Open browser on your local machine:
```
http://localhost:3000
```

## Alternative: One-liner

Start dashboard AND create tunnel in one command (from local machine):
```bash
ssh -L 3000:localhost:3000 -L 3001:localhost:3001 user@server "cd ~/.openclaw/workspace/projects/dashboard && ./start-dashboard.sh remote; bash"
```

Then open http://localhost:3000 locally.

## Commands

| Command | Description |
|---------|-------------|
| `./start-dashboard.sh` | Start for local access |
| `./start-dashboard.sh remote` | Start for remote access (shows tunnel instructions) |
| `./stop-dashboard.sh` | Stop all dashboard processes |
| `tail -f /tmp/dashboard-server.log` | View server logs |
| `tail -f /tmp/dashboard-client.log` | View client logs |

## Troubleshooting

**Port already in use?**
```bash
./stop-dashboard.sh
```

**Can't connect?**
- Make sure SSH tunnel is active
- Check firewall on server: `sudo ufw allow 3000` (if using UFW)
- Verify dashboard is running: `curl http://localhost:3001/api/health`
