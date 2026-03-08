# 🎧 Silent Disco -- Real-Time Audio Broadcast System

![Node](https://img.shields.io/badge/Backend-Node.js-green)
![React](https://img.shields.io/badge/Frontend-React-blue)
![Electron](https://img.shields.io/badge/Desktop-Electron-lightgrey)
![WebRTC](https://img.shields.io/badge/Streaming-WebRTC-orange)
![Socket.io](https://img.shields.io/badge/Realtime-Socket.io-black)

Silent Disco is a real-time audio broadcasting system that allows an
admin to stream system audio (Spotify, YouTube, etc.) to multiple
listeners using WebRTC.

------------------------------------------------------------------------

# Features

## System Audio Capture

Electron-based admin app captures desktop/system audio and broadcasts
it.

## Low Latency Streaming

Uses WebRTC peer-to-peer streaming for near real-time audio.

## Live Listener Count

Admin dashboard shows active listeners.

## Audio Visualizer

Dynamic audio visualizers built using Web Audio API.

## Sync Tuning (Anti Echo)

Delay slider allows users to manually sync audio across devices.

## Mobile Friendly

Listeners can join from any device browser.

------------------------------------------------------------------------

# Architecture

Admin Broadcaster (Electron) \| \| WebRTC v Signaling Server (Node.js +
Socket.io) \| \| Signaling v Listener App (React + Tailwind)

------------------------------------------------------------------------

# Tech Stack

Frontend: - React.js - Vite - Tailwind CSS - Web Audio API

Desktop Broadcaster: - Electron.js - WebRTC

Backend: - Node.js - Express.js - Socket.io

------------------------------------------------------------------------

# Project Structure

silent-disco ├── admin-client ├── listener-app └── server

------------------------------------------------------------------------

# Setup

Clone repo

git clone https://github.com/singhsubm/Audio-Broadcast-System.git

Build listener app

cd listener-app npm install npm run build

Start server

cd ../server npm install node index.js

Start admin broadcaster

cd admin-client npm install npm start

------------------------------------------------------------------------

# Future Improvements

-   Internet broadcasting with TURN server
-   Private rooms
-   Spotify API integration
-   Listener analytics

------------------------------------------------------------------------

Author: Shubham Singh
