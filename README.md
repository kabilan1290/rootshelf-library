# Root Shelf

A 3D library of free short manga about hard ideas. Walk in, pick a book and read, alone or with others.

**Open it: [rootshelf.xyz](https://rootshelf.xyz)** [ Claude did the heavy lifting ; only imagination is mine ]

[![A short preview of the Root Shelf launch video. Click it to download the video.](pictures/launch-video.webp)](pictures/launch-video.mp4?raw=true)

**[Download the launch video](pictures/launch-video.mp4?raw=true)**, 43 seconds with sound, 9 MB. Music: ["Immutable Truth"](https://github.com/taisei-project/taisei) by Tuck V (Taisei Project), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), edited. The sounds are in the [credits](pictures/launch-video-credits.md).

I'm building it for the Sarvam Year-End Hackathon, 25 to 30 December 2026.

## Why I built it

Back in 2022, I used to play CTFs regularly. My team was missing one thing: a crypto player. Nobody wanted to learn it, because in the harder CTFs, crypto is a lot of math. So I tried. I watched videos and read research papers, and I got bored. Then I found The Manga Guide to Cryptography. That's the book that helped me.

Because of AI, we stopped reading a lot of things. I want people to like reading again. That's why I made Root Shelf.

## What's inside

![Inside the library: the librarian says welcome, next to his books, the pets and Bolt the robot](pictures/library.webp)

- **Manga library:** 74 books in 343 chapters, about AI, hacking, startups, science and everyday life.
- **Librarian:** ask him by voice or by typing. He finds a book for you and tells you about it in your language.
- **Shared room:** up to 10 readers at a time. You see each other walk, sit and read, and you can wave or high-five.
- **Tools shelf:** over 300 open-source security tools, drawn as books.

## The manga

Every book takes one hard idea and tells it as a story. Here is one cover each from six of the shelves:

<p align="center">
  <img src="pictures/cover-whisper.webp" width="130" alt="Cover of The Whisper in the Page: prompt injection">
  <img src="pictures/cover-dragon.webp" width="130" alt="Cover of The Dragon in the Harness: agent harness">
  <img src="pictures/cover-vault.webp" width="130" alt="Cover of The Vault of Scrambled Names: passwords and hashing">
  <img src="pictures/cover-cake.webp" width="130" alt="Cover of The Cake Nobody Could Cut: equity">
  <img src="pictures/cover-fall.webp" width="130" alt="Cover of She Fell Past the Line: black holes">
  <img src="pictures/cover-ship.webp" width="130" alt="Cover of The Ship He Wouldn’t Leave: sunk cost">
</p>

And some pages from inside, about AI agents, passwords and DNA:

<p align="center">
  <img src="pictures/page-soup.webp" width="265" alt="A page about agent loops: a robot cook looks, thinks, acts and repeats">
  <img src="pictures/page-vault.webp" width="265" alt="A page about passwords: a machine tries one stolen word on every door">
  <img src="pictures/page-recipe.webp" width="265" alt="A page about DNA: the recipes are written on ladders">
</p>

## What we use from Sarvam

The librarian runs on five Sarvam models:

| Part | Model | What it does |
|---|---|---|
| Hearing | `saaras:v4` | Turns your voice into text and notices the language: English and 22 Indian languages |
| Thinking | `sarvam-105b-conversations` | Picks a book that fits and writes the answer. Runs on Sarvam's Token Factory |
| Live voice | `bulbul:v4-flash` | Says his answers aloud in English and 10 Indian languages |
| Recorded voice | `bulbul:v4-pro` | Acts the lines he says often, like his welcome. Each is made once and kept |
| Translation | `sarvam-translate:v1` | Writes his answer in the languages he can't say aloud yet |

The thinking goes through Token Factory's chat API, `/v2/chat/completions`. The code for all five is in `room/sarvam.mjs`.

## Languages

The librarian understands 23 languages and answers in the one you use:

- **He answers aloud in 11:** English, Tamil, Hindi, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi and Odia.
- **He answers in writing in 12:** Urdu, Assamese, Nepali, Konkani, Kashmiri, Sindhi, Sanskrit, Santali, Manipuri, Bodo, Maithili and Dogri.

The books and the rest of the site are in English.

## Built with

- **JavaScript:** nearly all of it, with no framework and nothing to install. HTML and CSS for the pages, and one small Python script that shrinks logos
- **three.js:** the 3D library
- **Cloudflare Workers and Durable Objects:** the shared room and the librarian

## Run it on your computer

You need git and Python 3, or any other small web server. The download is about 200 MB.

```
git clone https://github.com/kabilan1290/rootshelf-library
cd rootshelf-library/site
python3 -m http.server 8000
```

Open http://localhost:8000. You can walk around and read every book. The shared room and the librarian need a server of their own, so here you read alone.

If you change anything in `home/` or `src/`, run `node make-site.js` in the main folder to rebuild the pages.

## Put it on your own Cloudflare

You need Node.js 22.19 or newer and a Cloudflare account. For the librarian you also need a Sarvam API key. `my-root-shelf` stands for a name you pick.

1. **Sign in.** In the main folder, run `npx wrangler login`.
2. **Set up the room.** In `room/wrangler.jsonc`, delete the `routes` line, set `workers_dev` to `true`, and set `ORIGINS` to `https://my-root-shelf.pages.dev`.
3. **Start the room.** This prints its address, like `https://rootshelf-room.you.workers.dev`:

   ```
   cd room
   npx wrangler deploy
   ```

4. **Add your secrets.** Each command asks for the value, so it never lands in a file:

   ```
   npx wrangler secret put SARVAM_API_KEY
   npx wrangler secret put LIBRARIAN_PASS
   ```

   - `SARVAM_API_KEY` is your Sarvam key. The librarian first tests himself with it, which uses a little credit.
   - `LIBRARIAN_PASS` is optional: a pass of at least 20 characters for you as the owner. You enter it at `/library/owner/` on your site.

5. **Connect the site to your room.** Put the room's address into the `rootshelf-room` line of two files:
   - `site/library/index.html`: `wss://rootshelf-room.you.workers.dev/room`
   - `site/library/owner/index.html`: `https://rootshelf-room.you.workers.dev`
6. **Put the site online:**

   ```
   cd ..
   npx wrangler pages project create my-root-shelf --production-branch main
   npx wrangler pages deploy site --project-name my-root-shelf --branch main
   ```

If Cloudflare gives your site another address, put that one into `ORIGINS` and run `npx wrangler deploy` in `room/` again.

**Without a Sarvam key**, the library, the books and the shared room all work. The librarian just isn't there.
