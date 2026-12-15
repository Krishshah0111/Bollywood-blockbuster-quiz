# Bollywood Blockbuster Quiz

A real-time team Bollywood quiz for one shared host screen and team phones.

## Run locally
- Install Node.js 18 or later.
- Run `npm install`
- Run `npm start`
- Open `http://localhost:3000`

## How to play
1. On the main screen, create a host game and share the five-character room code.
2. Each team opens the same site on a phone, enters its team name and room code, and keeps the buzzer page open.
3. The host selects a category and point tile. The clue appears on the shared screen.
4. Teams buzz from their phones. The first buzz is shown on the host screen.
5. The host judges the spoken answer using Correct answer or Wrong answer.
6. First-attempt correct answer earns full points. A wrong answer loses the full question value. Remaining teams can buzz again; a correct later answer earns half points. Every incorrect attempt loses the full question value.
7. If nobody buzzes or no team answers correctly, the host closes the question and no extra points are awarded.

## Editing questions
Edit `questions.json`. There are 30 board entries: Story, Cast, Pair, Music and Odd One, each with 10, 20, 30, 40, 50 and 60 points. Each item needs `category`, `points`, `question`, and `answer`. Music entries also include `song` and `audio`; the host screen shows the matching audio player when a Music tile is selected. The six MP3 files are stored in `audio/`.

## Deployment
For Render Web Service use Build Command `npm install` and Start Command `npm start`. Keep Root Directory blank. The frontend files (`index.html`, `app.js`, `style.css`) are kept in the repository root to match the existing GitHub repository layout.

Room and score data are held in memory and reset if the server restarts. For a live event, keep the host screen open throughout the game.
