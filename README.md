# Bollywood Blockbuster Quiz

A multiplayer Bollywood trivia game using Node.js, Express and Socket.IO.

## Features
- Create a private room and share a 5-character room code
- Friends can join from their phones or computers
- Live question flow, 20-second timer, scoring and leaderboard
- 50 original quiz prompts across movies, actors, songs, directors and more
- Responsive layout for mobile and desktop

## Run locally
1. Install Node.js 18 or newer.
2. In this folder, run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:3000`.

## Deploy on Render
1. Upload this project to a new GitHub repository.
2. In Render, choose **New + → Web Service** and connect that repository.
3. Use build command `npm install` and start command `npm start`.
4. Choose the free instance if available in your account, then deploy.

The room/game state is held in server memory. It is suitable for casual play on one running server; active rooms reset if the service restarts.
