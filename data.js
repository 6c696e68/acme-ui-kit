// Content of the demo app window: who is in it and what the six chats say. chat.js draws it.
// Text markup: **bold**, __italic__, ++underline++, ~~strike~~, `mono`, ||spoiler||, [label](address).
// Every picture is a file in assets/art (drawn by tools/make-art.mjs); swap the path to use another one.
(() => {
  'use strict';

  // The address of this script is the site root: a page in a folder (relay/) and an address changed by
  // app.js (history.pushState) still find the pictures.
  const site = new URL('.', document.currentScript.src).href;
  const art = (name) => `${site}assets/art/${name}.svg`;
  const they = (t, x, more) => ({ t, x, ...more });
  const mine = (t, x, more) => ({ t, x, o: 1, ...more });
  const card = (t, name, title, caption, more) => ({ k: 'card', t, img: art(name), title, caption, source: 'acme.example', ...more });
  const file = (t, name, size, more) => ({ k: 'file', t, name, size, ...more });

  const people = {
    sophie: { name: 'Sophie', tone: 7 },
    milan: { name: 'Milan', tone: 4 },
    gustavo: { name: 'Gustavo', tone: 2 },
    camille: { name: 'Camille', tone: 6 },
    tobias: { name: 'Tobias', tone: 3 },
    dana: { name: 'Dana Whitlock', tone: 1 },
    stories: [{ name: 'Erin', tone: 2 }, { name: 'Bo', tone: 6, live: true }, { name: 'Pia', tone: 4 }],
  };

  const chats = [
    {
      id: 'fast', name: 'Fast', status: 'last seen recently', skin: 'classic',
      replies: ['Got it in one piece. That took less time than reading this sentence.', 'Sent and received. Told you it was quick!', 'Already here. Is there a speed limit on this thing?'],
      days: [
        { label: 'Earlier', items: [
          they('9:10 AM', 'Morning! Did you see that Acme now opens before the icon stops bouncing?'),
          mine('9:11 AM', 'I did. Cold start to the chat list in under a second, even on my old Mac.'),
          card('9:12 AM', 'card-fast-1', 'Instant start-up', 'Acme opens straight to your chats, even with thousands of them.'),
          they('9:13 AM', 'And search is instant now. I found last year’s invoice in two letters.'),
          card('9:14 AM', 'card-fast-2', 'Search as you type', 'Results appear while you are still typing, across every chat, file and link you have sent.', { o: 1 }),
          card('9:15 AM', 'card-fast-3', 'Smooth at any length', 'Scroll a chat with ten years of history and it stays at 120 frames a second.'),
          card('9:16 AM', 'card-fast-4', 'Quick reply', 'Answer from a notification without opening the window at all.', { o: 1 }),
        ] },
        { label: 'Wednesday', items: [
          they('6:58 PM', 'Back from the coast. Photos coming now 📷'),
          { k: 'album', t: '7:01 PM', imgs: [art('photo-coast-1'), art('photo-coast-2'), art('photo-coast-3')], cap: 'Three hundred shots, these are the best', rx: [['❤️', 1]] },
          mine('7:01 PM', 'That was quick. They look great 👏'),
          mine('7:01 PM', 'All three arrived before I blinked, honestly.'),
          they('7:02 PM', 'Full resolution too. Nothing is squeezed unless you ask Acme to compress it.'),
          they('7:03 PM', 'I’ll send the whole folder tonight, it is about nine gigabytes of raw.'),
        ] },
        { label: 'Thursday', items: [
          { k: 'link', t: '6:02 PM', url: 'acme.example/blog/how-we-made-uploads-twice-as-fast', site: 'Acme Blog', title: 'How we made uploads twice as fast without touching your connection', desc: 'A look at the parallel transfer engine behind version 5.3, and what it means for big files.', img: art('photo-upload') },
          mine('6:04 PM', 'Read it on the train. The part about resuming is clever.'),
          { k: 'gift', label: 'Fast sent you a gift worth 250 Sparks', emoji: '🎁', title: 'A gift from Fast', note: 'Open it to see what is inside', button: 'View' },
          { k: 'voice', t: '6:06 PM', dur: 23 },
          mine('6:07 PM', 'Ha, well deserved!', { reply: { name: 'Fast', x: 'Voice message' }, rx: [['😂', 1]] }),
        ] },
        { label: 'Yesterday', items: [
          { k: 'photo', t: '8:30 PM', img: art('photo-venue'), w: 300, h: 300, cap: 'The venue for Saturday. Stage on the left, the screen is nine metres across.', rx: [['🔥', 1, 1]] },
          mine('8:32 PM', 'Doors open at seven, sound check is at five sharp.', { fwd: 'Stage Crew' }),
          { k: 'contact', t: '8:33 PM', who: 'dana', phone: '+1 555 0142', button: 'Send Message' },
          { k: 'music', t: '8:40 PM', o: 1, title: 'Night Signal - Opening track (rough mix)', dur: 222 },
          they('8:44 PM', 'Sounds huge already. Is the film ready too?'),
          mine('8:46 PM', 'Rendering the last scene. I’ll send the full cut in an hour.'),
          they('8:47 PM', 'Can’t wait 🎬'),
        ] },
        { label: 'Today', items: [
          they('9:12 PM', 'Any news on the film? The crew is asking about it.'),
          mine('9:14 PM', 'Exported a minute ago. Sending you the original right now 🚀'),
          they('9:15 PM', 'Wait, the whole thing? Won’t that take all night to upload?', { wide: 1 }),
          mine('9:17 PM', 'Not here. Four gigabytes, exactly as it was exported.'),
          they('9:18 PM', 'No compression, no waiting. I love this 😍'),
          mine('9:24 PM', 'You can start watching while the rest is still arriving.'),
          they('9:26 PM', 'Perfect. I’ll put it on the big screen as soon as it lands.'),
          mine('9:33 PM', 'Sending it as a file now.'),
          they('9:35 PM', 'I’ll grab it on the Mac 💻'),
          file('9:41 PM', 'Launch film 4K.mov', '4 GB', { remote: 1, live: 1 }),
        ] },
      ],
    },
    {
      id: 'secure', name: 'Secure', status: 'last seen just now', skin: 'classic', secret: true,
      replies: ['Read it. It will be gone from both screens in a minute.', 'Safe with me. Nobody else can open this chat.', 'Received, and already disappearing.'],
      days: [
        { label: 'Earlier', items: [
          { k: 'svc', x: '**Secure** joined the secret chat.' },
          { k: 'note', title: 'Secret chats', lines: ['Encrypted from device to device', 'Nothing is kept on the servers', 'Messages can delete themselves', 'Forwarding is turned off'] },
          they('9:10 AM', 'Good morning. Is it true that a secret chat exists on two devices only?'),
          mine('9:11 AM', 'Yes. The keys never leave our devices, so not even Acme can read what we write in here.'),
          card('9:12 AM', 'card-secure-1', 'Encrypted end to end', 'Secret chats are locked with keys that exist only on the two devices that take part in them.'),
          they('9:13 AM', 'And if I lose my Mac? Can someone open the chats without me?'),
          card('9:14 AM', 'card-secure-2', 'Passcode and Touch ID', 'Lock Acme on its own, apart from the rest of your Mac.', { o: 1 }),
          card('9:15 AM', 'card-secure-3', 'Two-step sign-in', 'A password of your own on top of the login code, for every new device.'),
          card('9:16 AM', 'card-secure-4', 'Active sessions', 'See every device that is signed in and end any of them at once.', { o: 1 }),
        ] },
        { label: 'Monday', items: [
          they('6:40 PM', 'I am setting up the spare Mac. Can you send the door code?'),
          mine('6:41 PM', 'Sending it here. I set the timer, so it disappears a minute after you have read it.'),
          mine('6:41 PM', 'Screenshots get flagged in this chat by the way, so we would both know if someone took one 👀'),
          they('6:42 PM', 'Understood 🤐🤐🤐🤐'),
          { k: 'svc', x: '**Secure** took a screenshot!' },
          mine('6:43 PM', 'See? It told me straight away. No harm done, but that is exactly what I meant a moment ago 😄'),
          they('6:44 PM', 'Ha, sorry! I only wanted to save the address. I will write it down instead.'),
        ] },
        { label: 'Yesterday', items: [
          mine('7:02 PM', 'Here is the new code. Ready when you are.'),
          they('7:03 PM', 'Ready. Send it over and I will type it in before it vanishes.'),
          { k: 'sticker', t: '7:04 PM', emoji: '🙈' },
          mine('7:05 PM', 'The code for the side door is ||4417 2290 #||'),
          { k: 'voice', t: '7:06 PM', dur: 14, unheard: 1 },
          file('7:08 PM', 'Floor plan.pdf', '1.2 MB', { o: 1 }),
        ] },
        { label: 'Today', items: [
          they('9:39 PM', 'I am at the door now. Which keypad is it? There are two.'),
          { k: 'svc', x: 'Messages in this chat disappear after one minute' },
          mine('9:40 PM', 'One moment, checking.'),
          { k: 'media', img: art('photo-door'), w: 322, h: 215 },
          mine('9:41 PM', 'The left one. The code is on its way 🔑'),
          { k: 'svc', x: '**Secure** viewed the code' },
          mine('9:41 PM', 'You have one minute before it is gone.'),
          { k: 'bigemoji', t: '9:41 PM', emoji: '🫡' },
          they('9:41 PM', 'In! It is gone from my screen now. Thanks 🙌 🤫'),
        ] },
      ],
    },
    {
      id: 'powerful', name: 'Powerful', status: 'online', live: true, skin: 'violet', panel: true,
      replies: ['Loud and clear. Starting the call so everyone can hear it.', 'Pinned it for the whole group.', 'On it. The bot will post the summary at nine.'],
      days: [
        { label: 'Earlier', items: [
          they('9:10 AM', 'Is it true that Acme groups can hold 200,000 people now?'),
          mine('9:11 AM', 'It is, and the group call still sounds like we are all in one room.'),
          card('9:12 AM', 'card-powerful-1', 'Video calls for the whole team', 'Share your screen, raise a hand, and keep talking while you look through other chats.', { ratio: .5526 }),
          they('9:13 AM', 'Can we use it for the ride on Sunday? Twelve of us on the same call.'),
          card('9:14 AM', 'card-powerful-2', 'Picture-in-picture everywhere', 'The call floats above your other windows, so the map and the faces stay visible together.', { o: 1 }),
          card('9:15 AM', 'card-powerful-3', 'Round video notes', 'Record a quick video message in a circle and send it without leaving the chat.', { ratio: .6026 }),
          card('9:16 AM', 'card-powerful-4', 'Live maps', 'Share where you are for as long as the trip lasts, and stop with a single click.', { o: 1 }),
        ] },
        { label: 'Sunday', items: [
          mine('4:10 PM', 'We are rolling out. Starting the call now 🚴'),
          they('4:11 PM', 'Joined. I can hear everyone, even with the wind on the coast road.'),
          they('4:11 PM', 'Noise suppression is doing wonders. Jon sounds like a radio host 😄'),
          mine('4:12 PM', 'Turn left after the bridge. I am sharing my location in here.'),
          they('4:13 PM', 'Got you on the map. We are two minutes behind.'),
        ] },
        { label: 'Yesterday', items: [
          mine('3:14 PM', 'Here is the video from the top. Look at that view.'),
          { k: 'sticker', t: '3:15 PM', emoji: '🤩' },
          they('3:16 PM', 'That descent! Send it to the group, they will want to see it.', { rx: [['❤️', 1, 1]] }),
          { k: 'round', t: '3:17 PM', o: 1, img: art('photo-ride'), dur: 12 },
        ] },
        { label: 'Today', items: [
          they('9:12 PM', 'Found the cats that live at the café where we stopped. Look'),
          { k: 'collage', rows: [[art('cat-1'), art('cat-2')], [art('cat-3'), art('cat-4'), art('cat-5')]], sizes: [[112, 167], [77, 115, 82]] },
          mine('9:41 PM', 'Adopting all five. Call me, I want to hear everything.'),
          { k: 'call', t: '9:41 PM', title: 'Incoming Call', dur: '4m' },
        ] },
      ],
    },
    {
      id: 'private', name: 'Private', status: '2,503 members, 736 online', skin: 'green', plain: true, muted: true, group: true,
      replies: ['Noted. Only people in this group can see that.', 'Thanks! Your number stays hidden, as always.', 'Added to the plan for Saturday.'],
      replyFrom: 'sophie',
      days: [
        { label: 'Earlier', items: [
          they('9:10 AM', 'Welcome to the group! Your phone number stays hidden from everyone.'),
          mine('9:11 AM', 'Good to know. I only want people here to see my name and nothing else about me.'),
          card('9:12 AM', 'card-private-1', 'You decide who sees what', 'Phone number, last seen and photo each have their own audience.'),
          they('9:13 AM', 'You can also choose who is allowed to call you or add you to other groups.'),
          card('9:14 AM', 'card-private-2', 'Usernames instead of phone numbers', 'Let people reach you by a name you pick, and change it whenever you like.', { o: 1, ratio: .9 }),
          card('9:15 AM', 'card-private-3', 'Messages that clean up', 'Set a timer for a whole chat and old messages remove themselves on both sides.', { ratio: .9 }),
          card('9:16 AM', 'card-private-4', 'No ads built on your chats', 'Acme does not read your messages to sell things, and it never shares your data.', { o: 1, ratio: .9 }),
        ] },
        { label: 'Monday', items: [
          they('10:02 AM', 'Street party planning starts here! Add ideas below and we will vote on them tonight 🎉', { by: 'sophie' }),
          they('10:04 AM', 'Count me in. I can bring the speakers and lights.', { by: 'milan' }),
          they('10:05 AM', 'Great. We need a date first. I will put up a poll so everyone can answer without a fuss.', { by: 'sophie' }),
          they('10:09 AM', 'Street closures need a permit two weeks ahead, forms are on the city site 📝', { by: 'milan', fwd: 'Town Clerk' }),
          { k: 'venue', t: '10:12 AM', by: 'gustavo', img: art('map-1'), title: 'Linden Square Gardens', address: 'Old Town East' },
          { k: 'poll', t: '10:20 AM', by: 'camille', q: 'Which day works best?', kind: 'Poll', votes: 34, voted: 0, options: [['Saturday 14', 21], ['Sunday 15', 13]] },
          they('10:41 AM', 'Saturday it is, thanks everyone 🙌', { by: 'camille' }),
          { k: 'poll', t: '10:44 AM', by: 'camille', q: 'Quiz: how many neighbours came to the party last year?', kind: 'Anonymous Quiz', votes: 128, voted: 0, right: 0, options: [['About 220 of us', 88], ['Fewer than ninety', 40]] },
          they('10:52 AM', '220! We will need a bigger grill this time, and far more lemonade 🍋', { by: 'sophie' }),
        ] },
        { label: 'Yesterday', items: [
          { k: 'svc', x: '**Milan** pinned a message' },
          { k: 'link', t: '4:48 PM', by: 'milan', url: 'acme.example/party-plan', site: 'Notebook', title: 'Party plan', desc: 'Budget, tasks and the running order for Saturday, open to all members.', instant: 'Instant View' },
          file('4:55 PM', 'Street party budget.xlsx', '48 KB', { by: 'camille', remote: 1, rx: [['👍', 2], ['🙏', 1, 1]] }),
          { k: 'venue', t: '5:02 PM', by: 'tobias', img: art('map-2'), title: 'Corner Bakery Co', address: 'Opens at 7:00 AM' },
          { k: 'todo', t: '5:10 PM', by: 'sophie', title: 'Before Saturday', kind: 'Checklist', items: [['Book the street with the city', 'milan'], ['Order ice', 'camille'], ['Borrow extra tables'], ['Print the menu']] },
          mine('5:21 PM', 'I can take the tables. The school lends theirs out if we ask before Thursday noon.', { reply: { name: 'Sophie', x: 'Borrow extra tables' }, rx: [['❤️', 1]] }),
          { k: 'voice', t: '5:30 PM', by: 'tobias', dur: 31 },
          they('5:44 PM', 'Reminder that quiet hours start at ten, so the band plays its last song at half nine.', { by: 'camille', fwd: 'Neighbourhood News', rx: [['👍', 2]] }),
        ] },
        { label: 'Today', items: [
          they('9:02 PM', 'Speakers work 🔊', { by: 'milan' }),
          { k: 'svc', x: '**Sophie** started a call' },
          { k: 'sticker', t: '9:14 PM', by: 'sophie', emoji: '🥳' },
          { k: 'replycard', t: '9:15 PM', o: 1, quote: { name: 'Milan', x: 'Speakers work 🔊' }, x: 'Then we are ready. See you all at six 🎶 🥳' },
          { k: 'poll', t: '9:18 PM', by: 'camille', q: 'What should we grill? 🔥', kind: 'Anonymous Poll', votes: 183, options: [['Corn', 43], ['Fish', 29], ['A bit of everything, obviously', 111]] },
          they('9:21 PM', 'Everything it is. Bring your own plates and a chair if you can 🪑', { by: 'sophie', rx: [['👍', 3], ['🎉', 3]] }),
        ] },
      ],
    },
    {
      id: 'cloud', name: 'Cloud', status: 'online', live: true, skin: 'day', plain: true,
      replies: ['Saved. It is waiting for you on every device.', 'Synced a second ago.', 'Stored safely. Open it from any Mac you sign in to.'],
      days: [
        { label: 'Earlier', items: [
          they('9:10 AM', 'Everything you send in Acme is stored in the cloud and synced to every Mac.'),
          mine('9:11 AM', 'So I can start a message on the laptop and finish it on the desktop without a cable?'),
          card('9:12 AM', 'card-cloud-1', 'Drafts that follow', 'Start typing on one device and pick up the same sentence on another one.', { ratio: .771 }),
          they('9:13 AM', 'Yes, and files up to four gigabytes each stay available without filling your disk.'),
          card('9:14 AM', 'card-cloud-2', 'Unlimited cloud storage', 'Keep every photo, video and document for as long as you want.', { o: 1, ratio: .771 }),
          card('9:15 AM', 'card-cloud-3', 'Sign in on any number of Macs', 'Your chats appear in seconds, with history going back to day one.', { ratio: .771 }),
          card('9:16 AM', 'card-cloud-4', 'Download only on demand', 'Big files stay in the cloud until you open them, and can go back after.', { o: 1 }),
        ] },
        { label: 'Friday', items: [
          they('9:40 AM', 'The workshop recordings are uploaded. You can open them from the office or from home ☁️'),
          { k: 'link', t: '9:43 AM', o: 1, url: 'acme.example/drive/q3', site: 'Acme Docs', title: 'Q3 workshop', desc: 'Slides, recordings and notes from all three days, shared with the whole design team here.' },
          mine('9:44 AM', 'Adding the shared folder too, so nobody has to ask where the latest version lives.'),
          file('9:46 AM', 'Workshop.m4a', '86.2 MB', { remote: 1 }),
          they('9:47 AM', 'The slides are in there as well. Keynote kept every animation, which surprised me.'),
          file('9:48 AM', 'Slides.key', '240 MB', { o: 1 }),
        ] },
        { label: 'Yesterday', items: [
          they('11:02 AM', 'Sending the rest of the week while I still have the studio connection.'),
          file('11:04 AM', 'Day 2 - panel.mp4', '1.8 GB', { remote: 1 }),
          file('11:20 AM', 'Notes and actions.pdf', '320 KB', { o: 1 }),
          file('11:21 AM', 'Whiteboard.zip', '64 MB'),
          { k: 'photo', t: '1:40 PM', img: art('photo-workshop'), w: 240, h: 240, video: '0:42\n12.4 MB', play: 1 },
          { k: 'sticker', t: '1:42 PM', emoji: '💾' },
          mine('1:45 PM', 'All of it opened on my phone on the way home, by the way.'),
          they('1:46 PM', 'That is the point. One library, wherever you happen to sign in.', { rx: [['👍', 1, 1]] }),
        ] },
        { label: 'Today', flat: true, items: [
          { k: 'media', img: art('photo-team'), w: 213, h: 297 },
          they('4:22 PM', 'Full set: [acme.example/drive/workshop-photos-and-recordings-2026](#)'),
          file('4:38 PM', 'Team photo raw.dng', '38.5 MB'),
          { k: 'music', t: '6:02 PM', title: 'Closing session - live recording (edit)', dur: 3490 },
          they('8:48 PM', 'Saved the workshop recording so I can open it anywhere ☁️'),
        ] },
      ],
    },
    {
      id: 'creative', name: 'Creative', status: 'last seen recently', skin: 'pink', caret: false,
      replies: ['Love it. Sending you a sticker for that.', 'That colour is perfect. Keep it!', 'Brilliant. Putting it on the poster right now.'],
      days: [
        { label: 'Earlier', items: [
          they('9:10 AM', 'Have you tried the new themes? My whole app is pink today.'),
          mine('9:11 AM', 'Just did. Changing the accent colour takes one click and it looks brilliant.'),
          card('9:12 AM', 'card-creative-1', 'Themes for every kind of mood', 'Pick an accent, a wallpaper and a bubble style, or build a theme of your own.'),
          they('9:13 AM', 'The animated stickers are my favourite part. They move in the chat!'),
          card('9:14 AM', 'card-creative-2', 'Animated stickers', 'Thousands of free packs, and a simple way to make and share your own.', { o: 1 }),
          card('9:15 AM', 'card-creative-3', 'Formatting that helps', 'Bold, italic, quotes, code and spoilers, straight from the keyboard.'),
          card('9:16 AM', 'card-creative-4', 'Custom app icons', 'Choose the icon that sits in your Dock, from classic to neon.', { o: 1 }),
        ] },
        { label: 'Thursday', items: [
          they('5:01 PM', 'Working on the poster for the gig. Thoughts? 🎨'),
          mine('5:02 PM', 'Make the title bigger and keep the band name on one line.'),
          they('5:03 PM', 'Done. I also wrote the announcement with proper formatting, so the date stands out.'),
          mine('5:04 PM', 'Send it over, I will read it before it goes out 👀'),
        ] },
        { label: 'Yesterday', items: [
          they('5:10 PM', '**Live** on __Friday__, ++doors at 7++, ~~tickets £12~~ free, code `GIG-2026`, [info](#)'),
          { k: 'quote', t: '5:14 PM', o: 1, quote: 'Doors at 7, free entry, bring your friends.', x: 'Use this as the first line, it says everything.' },
          { k: 'code', t: '5:20 PM', lang: 'Swift', code: '{i:let} gig = {b:Poster}(theme: {u:.neon})' },
          { k: 'sticker', t: '5:22 PM', emoji: '🎸' },
          { k: 'photo', t: '5:30 PM', o: 1, img: art('photo-gig'), w: 220, h: 165, video: 'GIF' },
          { k: 'bot', t: '5:41 PM', name: 'Acme Paint Bot', x: 'Pick a style for your new sticker:', keys: [['Sketch', 'Watercolour'], ['Surprise me ✨']] },
        ] },
        { label: 'Today', items: [
          { k: 'map', img: art('map-3'), title: 'Live Location', address: 'updated just now' },
          mine('9:25 AM', 'On my way. Save me a front seat.'),
          { k: 'dice', t: '9:25 AM', emoji: '🎲' },
          mine('9:25 AM', 'A six! Fine, you choose the encore. I will bring snacks.'),
          they('9:25 AM', 'Perfect 🤘'),
          { k: 'round', t: '9:30 AM', img: art('photo-face'), dur: 9 },
          mine('9:41 PM', 'Best night in ages. Same again soon?'),
        ] },
      ],
    },
  ];

  window.ACME_DEMO = { owner: 'Alex', people, chats };
})();
