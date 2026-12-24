# Root Shelf

A 3D library of free short manga about hard ideas. Walk in, pick a book and read, alone or with others.

**Open it: [rootshelf.xyz](https://rootshelf.xyz)** [ Claude did the heavy lifting ; only imagination is mine ]

I'm building it for the Sarvam Year-End Hackathon, 25 to 30 December 2026.

## Why I built it

Back in 2022, I used to play CTFs regularly. My team was missing one thing: a crypto player. Nobody wanted to learn it, because in the harder CTFs, crypto is a lot of math. So I tried. I watched videos and read research papers, and I got bored. Then I found The Manga Guide to Cryptography. That's the book that helped me.

Because of AI, we stopped reading a lot of things. I want people to like reading again. That's why I made Root Shelf.

## What's inside

- **Manga library:** 74 books in 343 chapters, about AI, hacking, startups, science and everyday life.
- **Librarian:** ask him by voice or by typing. He finds a book for you and tells you about it in your language.
- **Shared room:** up to 10 readers at a time. You see each other walk, sit and read, and you can wave or high-five.
- **Tools shelf:** over 300 open-source security tools, drawn as books.

## What we use from Sarvam

The librarian runs on five Sarvam models:

| Part | Model | What it does |
|---|---|---|
| Hearing | `saaras:v4` | Turns your voice into text and notices the language: English and 22 Indian languages |
| Thinking | `sarvam-105b-conversations` | Picks a book that fits and writes the answer |
| Live voice | `bulbul:v4-flash` | Says his answers aloud in English and 10 Indian languages |
| Recorded voice | `bulbul:v4-pro` | Acts the lines he says often, like his welcome. Each is made once and kept |
| Translation | `sarvam-translate:v1` | Writes his answer in the languages he can't say aloud yet |

The code for this is in `room/sarvam.mjs`.

## Built with

- Plain JavaScript, with no framework
- three.js for the 3D library
- Cloudflare Workers and Durable Objects for the shared room and the librarian
