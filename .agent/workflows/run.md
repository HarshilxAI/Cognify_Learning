---
description: How to run the Neuro-Adapt-Ai project (server + client)
---

# Running the Neuro-Adapt-Ai Project

// turbo-all

## Steps

1. Start the backend server:
```bash
node index.js
```
Run this from `c:\Users\user\Desktop\Neuro-Adapt-Ai\server`

2. Start the frontend dev server (in a separate terminal):
```bash
npm run dev
```
Run this from `c:\Users\user\Desktop\Neuro-Adapt-Ai\client`

3. Open the app in the browser at `http://localhost:5173`

## Notes
- The server requires MongoDB to be running (connection string in `server/.env`)
- The server runs on port 5000 by default
- The client (Vite) runs on port 5173 by default
