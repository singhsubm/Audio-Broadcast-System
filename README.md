# Silent Disco — real-time audio broadcast prototype

A multi-client audio broadcast prototype with an Electron broadcaster, a React listener interface, a Socket.IO signalling server, and WebRTC peer connections.

## Architecture

- `admin-client/`: Electron desktop broadcaster and system-audio capture UI.
- `server/`: Express static hosting and Socket.IO signalling relay.
- `listener-app/`: React/Vite listener client with Web Audio controls and visualizer.
- `listener-client/`: additional listener UI artefact retained from the original project.

## Features

- WebRTC offer/answer and ICE-candidate signalling.
- Listener registration and active listener count.
- Audio visualizer, gain control, and listener-side delay tuning.
- Electron desktop broadcaster prototype.

## Run locally

Install and build the listener app:

```bash
cd listener-app
npm install
npm run build
```

Start the signalling server in another terminal:

```bash
cd server
npm install
npm start
```

The server listens on port `4000` by default. Set `PORT` to override it. `GET /health` returns a small health response.

Update `listener-app/src/socket.js` to point to the host running the server. Then start the broadcaster:

```bash
cd admin-client
npm install
npm start
```

## Signalling rules

The server tracks one active broadcaster and a set of registered listeners. Only the active broadcaster may send offers to registered listeners. Only a registered listener may answer the active broadcaster. ICE candidates may travel in either direction within that active session. Invalid signalling attempts receive `signaling-error` and are not relayed.

Run the policy tests:

```bash
cd server
npm test
```

## Security and deployment limitations

**This repository is a prototype, not a production-ready public streaming service.** The broadcaster registration event is not authenticated: a client that connects first may claim the broadcaster role. The server also uses permissive CORS for development. Do not expose this service to an untrusted network or the public internet until broadcaster authentication, explicit origin allowlisting, room isolation, TURN configuration, transport limits, and abuse controls are implemented.

System-audio capture can include private material. Broadcast only audio you have the right to share, and notify listeners before starting a stream.

## Known limitations

- Only one global broadcaster is supported; there are no private rooms or multi-tenant isolation.
- The sample listener socket URL is a local-network development address and must be changed for each deployment.
- The project does not include a TURN server configuration; peer connectivity may fail across restrictive NATs/firewalls.
- End-to-end audio quality and multi-listener scaling have not been benchmarked.

## License

No explicit license is currently declared. Contact the repository owner before reusing this code.
