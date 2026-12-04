# Survivors Co-op
Original Vampire-Survivors-style co-op game. Node + WebSocket server (authoritative), canvas client, original pixel-art sprites.

Run locally: `npm install && npm start` -> http://localhost:3000

Deploy on Render: push this folder to GitHub, New > Blueprint (uses render.yaml) or Web Service with build `npm install`, start `node server.js`.

Regenerate sprites: `pip install pillow && python tools/make_sprites.py`
