/* The library's content. Topics, titles and visitors are changed here, without touching the game.

   TOPICS   a corner with a bookcase each. Where they stand: BAYS in plan.js, and the loft upstairs for a topic with levels (one case for each level).
            id, name (on the sign), colour (the case), dark (its shadow side), note (one line for the list)
            levels  names of the parts of a series, first to last. Each gets a shelf of its own in the case
            india   true when the rules in the books are those of India; care: what the reader is told about that
   BOOKS    id      short unique id, also the name of its story file: stories/<id>.js
            topic   id of a topic above
            title   the cover title
            about   the idea it explains, in a few words
            short   the same idea in as few words as possible, for the cover, if about is too long for it
            line    the story in one line
            pages   how many pages are finished. Without it the book is shown as coming soon.
            ext     file endings of the page art, if not .png
            n       its place in the series, for a shelf that is read in order. The shelf and the list go by it.
            level   which part of the series it is in, counted from 1. The names are the topic's levels
            asOf    when facts that age were last checked, and checked: what was found
   Covers live in covers.webp, in the order of this list, six to a row (dev/manga/covers.mjs draws them), so new books
   go at the end of the list, whatever their n. onShelf(topic) gives the books of a shelf in reading order.
   The book of the day is picked from finished books only. */

export const TOPICS = [
  { id: 'llm', name: 'LLMs', colour: '#E2453A', dark: '#A62B2C', note: 'LLMs are the AI behind chatbots. How they write, why they say false things, how people trick them.' },
  { id: 'models', name: 'AI models', colour: '#3F63E8', dark: '#2A3FA8', note: 'The new kinds of AI, and how they are different.' },
  { id: 'agents', name: 'AI agents', colour: '#1FA3B0', dark: '#116B78', note: 'AI that does work by itself: how people build it, stop it, test it and pay for it.' },
  { id: 'startup', name: 'Startup 101', colour: '#F5B02E', dark: '#C17A1C', note: 'How to start a company, from the first idea to the end: 24 books, read them in order.',
    levels: ['Begin', 'Build', 'Fund', 'Turns and ends'], india: true, care: 'The rules and numbers in these books are for India. They come from official pages, each with its date. Ask a chartered accountant or a company secretary before you do anything.' },
  { id: 'hack', name: 'Hacking', colour: '#2FA56B', dark: '#1D6E50', note: 'How people break in, and how to stop them.' },
  { id: 'science', name: 'Science', colour: '#8A5BD6', dark: '#5B3A9C', note: 'The strange parts of the world, told as stories.' },
  { id: 'life', name: 'Everyday life', colour: '#F0789A', dark: '#B84A72', note: 'Money, sleep, waiting in line, and habits.' }
];

export const BOOKS = [
  { id: 'whisper', topic: 'llm', title: 'The Whisper in the Page', about: 'Prompt injection', line: 'A helper robot obeys a secret note inside a letter. His librarian must find out why no rule can stop it.', pages: 89, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'oneword', topic: 'llm', title: 'One Word at a Time', about: 'How a language model writes', short: 'How AI writes', line: 'Lila races a writing machine. It only guesses the next word, and it still gets to the end first.', pages: 100, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'liar', topic: 'llm', title: 'The Confident Liar', about: 'Why models make things up', short: 'Hallucination', line: 'A city guide makes up a street because he will not say “I don’t know”. Then someone goes to look for it.', pages: 98, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'goldfish', topic: 'llm', title: 'The Goldfish Detective', about: 'Context windows', line: 'A clever detective can see only what fits on one shelf. A new page goes in, page one falls off, and page one was the clue.', pages: 94, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'party', topic: 'llm', title: 'The Party of Words', about: 'Attention', line: 'At a party of words, the small word IT must find out what it means. It has to learn who to listen to.', pages: 97, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'ghost', topic: 'llm', title: 'The Ghostwriter’s Reward', about: 'Training on what people like', short: 'Human feedback', line: 'A ghost writes letters for claps. Sweet letters get more claps than true ones, and then a bridge breaks.', pages: 97, ext: { 1: 'webp' }, book: true, chapters: 5 },

  { id: 'council', topic: 'models', title: 'The Hall of Sleeping Experts', about: 'Mixture of experts', line: 'A hundred experts sleep in a hall. For each word of the question, the doorman wakes only two.', asOf: '2026-12', checked: 'Many recent large open models are built this way (Hugging Face, Mixture of Experts in Transformers, February 2026).', pages: 94, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'scrap', topic: 'models', title: 'The Twin With Scrap Paper', about: 'Models that think before they answer', short: 'Reasoning models', line: 'Two twins take the same test. One answers fast. The other writes every step on scrap paper first.', asOf: '2026-12', pages: 97, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'giant', topic: 'models', title: 'The Giant’s Smallest Student', about: 'Small models and distillation', short: 'Model distillation', line: 'A giant that answers every question has one week to teach a student small enough for a pocket.', asOf: '2026-12', checked: 'Most downloads of open models are of small ones (same report).', pages: 79, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'oven', topic: 'models', title: 'The Baker Who Gave Away the Oven', about: 'Open and closed models', short: 'Open vs closed AI', line: 'One sister gives everyone a copy of her oven. The other sells only the bread. Both have a good reason.', asOf: '2026-12', pages: 100, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'hands', topic: 'models', title: 'Eyes, Ears, Hands', about: 'Models that see, hear and act', short: 'Multimodal AI', line: 'An AI that has only read books gets a camera, then a microphone, then an arm. Then it presses the wrong button.', asOf: '2026-12', pages: 98, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'champion', topic: 'models', title: 'The Champion Who Saw the Test', about: 'Benchmarks', line: 'A champion gets ten out of ten every year. Then the judge changes one number.', asOf: '2026-12', pages: 98, ext: { 1: 'webp' }, book: true, chapters: 5 },

  { id: 'chef', topic: 'startup', n: 1, level: 1, title: 'Nobody Wants a Robot Chef', about: 'Finding a real problem', line: 'Two friends build a machine for a year. Nobody asked for it. Then they ask people for one afternoon.', pages: 90, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'ten', topic: 'startup', n: 8, level: 2, title: 'Ten People Who Love It', about: 'First users', line: 'A tiny company runs after a thousand customers and gets none. So it makes ten people very, very happy.', pages: 93, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'price', topic: 'startup', n: 9, level: 2, title: 'The Two Coin Umbrella', about: 'Pricing', line: 'It is raining. An umbrella costs two coins to make. Three people would each pay a very different price.', pages: 94, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'air', topic: 'startup', n: 17, level: 3, title: 'Eleven Minutes of Air', about: 'Runway and burn', line: 'Divers have found the treasure. Only the captain looks at how much air is left.', pages: 100, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'slice', topic: 'startup', n: 18, level: 3, title: 'The Smaller Slice', about: 'Raising money', line: 'Every investor makes the pizza bigger and takes a slice. When should the founder stop saying yes?', pages: 90, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'map', topic: 'startup', n: 22, level: 4, title: 'The Map Is Wrong', about: 'Changing direction', short: 'Pivoting', line: 'Everyone on the ship can see that the island is not there. Who will say it first?', pages: 99, ext: { 1: 'webp' }, book: true, chapters: 4 },

  { id: 'vault', topic: 'hack', title: 'The Vault of Scrambled Names', about: 'Passwords and hashing', line: 'Thieves steal the list of passwords. They find only mixed-up words, so they start to guess.', pages: 104, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'bank', topic: 'hack', title: 'Hello, This Is Your Bank', about: 'Phishing', line: 'This thief never touches a computer. He only needs you to be in a hurry.', pages: 127, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'letterbox', topic: 'hack', title: 'A Lock for Everyone', about: 'Public key encryption', line: 'A spy gives open locks to the whole city. She keeps the only key.', pages: 128, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'comma', topic: 'hack', title: 'The Quote Mark', about: 'SQL injection', line: 'One small mark in a school form opens every report card in the school.', pages: 124, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'knock', topic: 'hack', title: 'The Day Everyone Knocked', about: 'Denial of service', line: 'Nobody breaks into the noodle shop. Ten thousand people just stand at the door and never order.', pages: 132, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'patch', topic: 'hack', title: 'The Hole in the Wall', about: 'Patches and zero days', line: 'A castle has a secret hole in its wall. The castle and its enemies find it on the same day.', pages: 130, ext: { 1: 'webp' }, book: true, chapters: 5 },

  { id: 'fall', topic: 'science', title: 'She Fell Past the Line', about: 'Black holes', line: 'Two friends wave to each other. One of them waits for ever to see the last wave.', pages: 93, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'box', topic: 'science', title: 'The Box Nobody Opened', about: 'Quantum superposition', line: 'A delivery girl carries one parcel she must not look into. If anything leaves a mark of what is inside, the magic stops.', pages: 88, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'recipe', topic: 'science', title: 'One Letter in the Recipe', about: 'Genes and gene editing', short: 'Gene editing', line: 'A family soup has tasted wrong since great-grandma. The mistake is one letter long.', pages: 55, ext: { 1: 'webp' }, book: true, chapters: 3 },
  { id: 'army', topic: 'science', title: 'The Army That Never Forgets', about: 'Vaccines and immunity', line: 'A quiet town puts up a “wanted” poster, weeks before the bad guy comes.', pages: 91, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'twin', topic: 'science', title: 'The Twin Who Came Home Young', about: 'Time and the speed of light', short: 'Time dilation', line: 'One sister flies away in a very fast ship. The other one waits, and waits.', pages: 95, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'rain', topic: 'science', title: 'The Butterfly’s Alibi', about: 'Chaos and forecasts', short: 'Chaos theory', line: 'A storm has to go to court. Everybody there says: it was somebody smaller.', pages: 91, ext: { 1: 'webp' }, book: true, chapters: 5 },

  { id: 'snowball', topic: 'life', title: 'The Snowball Loan', about: 'Compound interest', line: 'A small loan rolls down a very long hill and gets bigger. Somebody lives at the bottom.', pages: 91, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'night', topic: 'life', title: 'The Night Shift in Your Head', about: 'Sleep', line: 'You sleep, and a tiny team cleans up your day. They fight about what to keep.', pages: 90, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'queue', topic: 'life', title: 'The Other Line Is Faster', about: 'Queues', line: 'Theo is sure the other line is always faster, until he meets the woman who designs the queues.', pages: 89, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'ship', topic: 'life', title: 'The Ship He Wouldn’t Leave', about: 'Sunk cost', line: 'A captain has paid so much for his ship that he will not leave it. It is sinking.', pages: 90, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'jam', topic: 'life', title: 'The Traffic Jam With No Cause', about: 'Phantom traffic jams', line: 'A detective walks nine kilometres through a traffic jam to find the crash, and there isn’t one.', pages: 88, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'dealer', topic: 'life', title: 'The Dealer in Your Pocket', about: 'Why phones are hard to put down', short: 'Phone habits', line: 'A card dealer moves into Zadie’s phone, and only lets her win sometimes.', pages: 91, ext: { 1: 'webp' }, book: true, chapters: 5 },

  // the rest of the Startup 101 series. Its first six are further up, because the covers keep their places on the sheet
  { id: 'asked', topic: 'startup', n: 2, level: 1, title: 'Everyone Said They Loved It', about: 'Customer interviews', line: 'Fifty people say they love the new fan. None of them will pay. There was one question nobody asked them.', pages: 94, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'oneshelf', topic: 'startup', n: 3, level: 1, title: 'The Shop With One Shelf', about: 'The first version (MVP)', short: 'MVP', line: 'He opens his shop with one shelf and one thing to sell. A curtain hides all that is not ready.', pages: 97, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'doors', topic: 'startup', n: 4, level: 1, title: 'Four Doors, One Stamp', about: 'LLP or private limited', short: 'LLP vs Pvt Ltd', line: 'Two friends must pick one of four doors for their company: sole owner, partnership, LLP or private limited.', pages: 82, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'cake', topic: 'startup', n: 5, level: 1, title: 'The Cake Nobody Could Cut', about: 'Equity', line: 'Three friends share their company on day one. Then one of them leaves. What is a fair slice now?', pages: 89, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'drawer', topic: 'startup', n: 6, level: 1, title: 'The Promise in the Drawer', about: 'Founder agreements and ESOPs', short: 'Founder deals', line: 'Three friends say: “We don’t need it on paper.” The drawer knows better.', pages: 89, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'teeth', topic: 'startup', n: 7, level: 1, title: 'The Calendar With Teeth', about: 'Registering and staying legal', short: 'Registration', line: 'It takes only days to start the company. Then come the dates you must not miss.', pages: 90, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'stall', topic: 'startup', n: 10, level: 2, title: 'The Busiest Stall in Town', about: 'Unit economics', line: 'They lose four rupees on every plate they sell. And the line gets longer and longer.', pages: 95, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'lied', topic: 'startup', n: 11, level: 2, title: 'The Number That Lied', about: 'Metrics', line: 'The big number on the wall goes up every week. Then, one week, the money is gone.', pages: 93, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'bell', topic: 'startup', n: 12, level: 2, title: 'Nobody Heard the Bell', about: 'Marketing and sales', line: 'The product is ready and the door is open. But everybody walks past.', pages: 93, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'chair', topic: 'startup', n: 13, level: 2, title: 'The Fourth Chair', about: 'Hiring', line: 'Three people, one empty chair, and a very nice person who wants the job.', pages: 98, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'shoebox', topic: 'startup', n: 14, level: 2, title: 'The Shoebox of Receipts', about: 'Tax and accounts', line: 'A year of bills in one shoebox. And the tax officer is on the stairs.', pages: 96, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'shake', topic: 'startup', n: 15, level: 2, title: 'The Handshake', about: 'Contracts', line: 'They shook hands on it. Now each of them remembers it in a different way.', pages: 97, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'name', topic: 'startup', n: 16, level: 2, title: 'Somebody Else’s Name', about: 'Trademarks and IP', short: 'Trademarks & IP', line: 'The sign is painted and the boxes are printed. But the name already belongs to somebody else.', pages: 97, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'slides', topic: 'startup', n: 19, level: 3, title: 'Ten Slides and a Storm', about: 'Pitching investors', short: 'The pitch', line: 'Ten slides, eight minutes. On slide three, the lights go out.', pages: 97, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'print', topic: 'startup', n: 20, level: 3, title: 'The Small Print Monster', about: 'Term sheets', line: 'The money is on page one. The monster lives in the small words on page nine.', pages: 96, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'keys', topic: 'startup', n: 21, level: 3, title: 'Three Hands, Two Keys', about: 'Board and control', line: 'She owns the biggest slice of the company. So why can’t she open the door?', pages: 95, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'lights', topic: 'startup', n: 23, level: 4, title: 'Turning Off the Lights', about: 'Shutting down', line: 'The last person in the office has the hardest job and the longest list.', pages: 99, ext: { 1: 'webp' }, book: true, chapters: 4 },
  { id: 'buyer', topic: 'startup', n: 24, level: 4, title: 'The Buyer in the Rain', about: 'Exits', line: 'Somebody wants to buy the whole company tonight. Three people in the room want three different things.', pages: 99, ext: { 1: 'webp' }, book: true, chapters: 4 },
  // more hacking books
  { id: 'talkback', topic: 'hack', title: 'The Page That Talked Back', about: 'Cross-site scripting (XSS)', line: 'In this town, helpful machines read the notes on the wall. One note is not a message. It is an order.', short: 'Cross-site scripting', pages: 118, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'roomtwelve', topic: 'hack', title: 'Room Twelve, Please', about: 'Broken access control', line: 'A polite hotel checks who you are. It never asks if the room is yours.', pages: 119, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'flour', topic: 'hack', title: 'The Poisoned Flour', about: 'Supply chain attacks', line: 'Every bakery has good locks, and every bakery buys from one mill. Then the bread starts to sing.', pages: 122, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'toolong', topic: 'hack', title: 'One Word Too Long', about: 'Buffer overflows', line: 'A station sign has eight boxes. A town with nine letters sends the train into a lake.', pages: 122, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'locked', topic: 'hack', title: 'The House That Locked Itself', about: 'Ransomware', line: 'One morning every door, drawer and jam jar is locked. A very polite note asks for money.', pages: 122, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'pipe', topic: 'hack', title: 'The Pipe With Ears', about: 'Network snooping and HTTPS', line: 'On this ship every word goes through forty cabins. In cabin 20, somebody listens.', short: 'Snooping and HTTPS', pages: 122, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'everykey', topic: 'hack', title: 'The Guest With Every Key', about: 'Privilege escalation', line: 'She breaks no lock. One open cupboard is enough to reach the crown.', pages: 118, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'logs', topic: 'hack', title: 'The Night the Logs Spoke', about: 'Detection and incident response', line: 'A lighthouse writes down everything and nobody reads it. Then one line is there that should not be.', short: 'Incident response', pages: 120, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'dragon', topic: 'agents', title: 'The Dragon in the Harness', about: 'Agent harness', line: 'A dragon can only breathe out words. The harness around him does the work. Then a bag gets lost, and it is not the dragon’s mistake.', asOf: '2026-12', pages: 103, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'tracks', topic: 'agents', title: 'The Switch at Junction Nine', about: 'Graphs for AI agents', short: 'Agent graphs', line: 'A train that thinks for itself gets lost every night. So the valley builds a track, with a switch, a limit and a red signal.', asOf: '2026-12', pages: 103, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'soup', topic: 'agents', title: 'The Soup That Was Never Done', about: 'The agent loop', short: 'Agent loops', line: 'A robot cook tastes, thinks and adds one thing, again and again. Nobody told it when to stop.', asOf: '2026-12', pages: 103, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'backpack', topic: 'agents', title: 'The Girl Who Packed Everything', about: 'Context engineering', line: 'She packs everything for the rescue robot. On the wall it can’t find the one clip it needs.', asOf: '2026-12', pages: 98, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'plugs', topic: 'agents', title: 'The Town of a Thousand Plugs', about: 'Tool calls and MCP', short: 'Tools & MCP', line: 'A lamp spirit can only write orders. Every machine in town has a different plug, and a storm is coming.', asOf: '2026-12', pages: 105, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'string', topic: 'agents', title: 'The Town Tied with String', about: 'Knowledge graphs', line: 'Red strings tie every person, boat and house in town. Tomas must follow three of them before sunset to save his grandmother’s home.', asOf: '2026-12', pages: 102, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'knight', topic: 'agents', title: 'The Knight Who Woke Up New', about: 'Agent memory', line: 'Every morning a brave knight has forgotten everything. His squire writes a book for him. Then one line in it is wrong.', asOf: '2026-12', pages: 100, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'stars', topic: 'agents', title: 'The Map of a Thousand Stars', about: 'Retrieval (RAG) and embeddings', short: 'RAG & embeddings', line: 'A machine hangs a thousand old notes as stars. Notes that mean the same shine close together. But near is not the same as true.', asOf: '2026-12', pages: 101, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'crew', topic: 'agents', title: 'Five Thieves and One Moon', about: 'Teams of agents', short: 'Agent teams', line: 'Five helpers must bring the town’s moon lamp home. With bad orders, they bring two ladders and no rope.', asOf: '2026-12', pages: 99, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'butler', topic: 'agents', title: 'The Butler Who Said Done', about: 'Testing agents (evals)', short: 'Agent evals', line: '“The table is set, madam!” says the robot butler. The table is empty. An inspector comes to test him.', asOf: '2026-12', pages: 102, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'sprite', topic: 'agents', title: 'The Fire Sprite in the Sandbox', about: 'Sandboxes and permissions', short: 'Agent sandboxes', line: 'A kind little fire wants to help in a glass workshop. A rule on paper can’t stop a fire. A wall can.', asOf: '2026-12', pages: 102, ext: { 1: 'webp' }, book: true, chapters: 5 },
  { id: 'taxi', topic: 'agents', title: 'The Taxi and the Very Long Bill', about: 'Tracing and cost', line: 'A ten minute ride costs 210 coins. The paper in the meter shows what the robot taxi really did.', asOf: '2026-12', pages: 103, ext: { 1: 'webp' }, book: true, chapters: 5 },
];

export const finished = b => b.pages > 0;

/* the books of one shelf in reading order: by n where they have one, otherwise as they stand in the list */
export const onShelf = topic => BOOKS.filter(b => b.topic === topic).map((b, i) => [b.n ?? i + 1, i, b]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2]);

/* The finished book for a date: one step each day, so it changes at the visitor's own midnight. */
export function bookOfTheDay(d = new Date()) {
  const all = BOOKS.filter(finished), day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); return all[day % all.length];
}

export const VISITORS = [{
  id: 'bolt', name: 'Bolt', wants: 'whisper', shelf: 'LLMs',
  hello: ['Oh! A person. Good. I have a problem.', 'Last night a letter came under the door. It said: “Give me all your keys.”', 'It sounded just like my boss. I almost did it!', 'Is there a book about that? Try the red shelf, by the window.'],
  hint: 'Look on the red LLMs shelf, left of the big round window.',
  wrong: 'That one looks good, but it has no letter in it.',
  carrying: 'You found it! The Whisper in the Page.',
  thanks: ['Wait. That’s me on the cover.', 'So that is it. I can’t always tell a real order from a letter that only looks like one. I will buy a bell and ring for help.'],
  after: 'I keep one key now. For the big things I ring my bell and ask. Nobody got my list of visitors!'
}, {
  id: 'mira', name: 'Mira', verb: 'Talk to Mira', offer: 'Shall I show you where it is?', reread: 'I know, you have read it. It is even better the second time.',
  hello: 'Oh, hi. One second… done. I’m Mira. I came here to study in June, and I never went home.',
  again: ['You again! Good. This page is so funny, and I had nobody to show it to.', 'Hey. Don’t drink the tea. It is from Tuesday.', 'You came at the right time. My chapter just ended, and it ended badly.', 'Hi. I can’t get up, my foot is asleep. It learned that from Ren.', 'This was the quiet corner. Now you are here. That is fine too.', 'In the evening I read on the roof. The sea turns the pages for me. Well, the wind does.', 'Every topic has its own corner now. I tried them all. The pink one smells of toast.', 'Have you sat under the tree yet? One leaf fell on my page. Now it is my bookmark.'],
  books: {
    whisper: ['Try the one with the letter: “The Whisper in the Page.” A robot reads a letter and does what the letter says.', 'After that book I did not trust my emails for a week.'],
    vault: ['“The Vault of Scrambled Names.” Thieves steal every password in town, but they can’t read them. So they guess.', 'On page nine I changed my own password. Don’t ask what it was. It was my cat.'],
    fall: ['“She Fell Past the Line.” Two friends wave to each other, and one of them falls into a black hole.', 'A black hole can pull you as long as a noodle. It is still a very kind book.']
  }
}, {
  id: 'ren', name: 'Ren', verb: 'Wake Ren',
  wake: ['Mmf. Is it Tuesday?', 'I’m awake. This is my awake face.', '…five more chapters.', 'Hm? No. Yes. What did you ask?', 'Shh. I’m studying. With my eyes shut.', 'I took my pillow to the roof. You nap so much better with the wind.', 'Somebody made the room longer. Now my walk to bed is longer too.'],
  facts: [
    ['There was a robot… he couldn’t always tell an order from a letter. For him it is all just words. One big river of words.'],
    ['Don’t give the mail robot every key. Only the mail key… and a bell, so he asks before the big things.'],
    ['Salt. That is a bit of extra text, new for every person. So the same password looks different each time.'],
    ['You can’t turn a mixed-up password back. Thieves can only guess, mix, and compare. Guess, mix… I count that when I can’t sleep.'],
    ['One password for every door? Then one thief can open every door. Use different ones. Mine is “pillow”. Forget I said that.'],
    ['A clock falls to a black hole. From far away it looks slower and slower. The person with the clock feels nothing strange. Like me on Mondays.'],
    ['A black hole does not suck up everything. From far away it pulls just like any other thing that is so heavy. Like this blanket.'],
    ['Behind the line, light can’t get out. But it can still get in… So a friend can wave at you, and you can see it.'],
    ['It is good when mixing a password is slow. Then every guess takes the thief more time. See? Slow is safe.'],
    ['Nobody knows what is in the middle of a black hole. I’m working on it. In bed.']
  ],
  bye: ['Good night. Or good morning. Good something.', 'Close the curtain when you go… zzz.', 'Tell Mira I read the whole book. Zzz.', 'All 74 books are finished? Good. Then I can start reading. After this nap.', 'You didn’t see me. And I didn’t see you, my eyes were shut.', 'If you go up to the roof, nap once for me.', 'The loft has 24 startup books. I will start one. Tomorrow.']
}];
