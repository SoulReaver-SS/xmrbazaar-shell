# Design log

There is a version of this app in which a ferris wheel, a dead truck and a forest hang below each other, and the question is how much fog should be between them.

We drew it with a lot of fog. We drew it with less. We drew all six orders in which a wheel, a truck and a forest can hang.

This is an app for a marketplace. What it was supposed to do is tell you that somebody has answered your message.

So how did we end up in the fog? This is the story of that, in broad strokes. [DESIGN.md](DESIGN.md) says how everything works. This one says how often we were wrong first. The pictures are sketches and earlier versions from along the way, with a few of how it came out. The links lead to the changes themselves.

*What is marked with a star is not in the version you can install today. It comes with the next release, and details can still change.*

---

## Guests

It began with alerts that didn't arrive. XmrBazaar has no app, so we put a shell around the real site. Logging in, encryption and orders stay the site's own. That makes us guests in somebody else's house, and it turned out that we had to learn how to behave like guests.

For example, we walked in wearing purple. [The very first version](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/f702b24) was pitch black and purple, and fifteen minutes later there were [forty color schemes](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/5f77297). The only thing that was clear was that it couldn't be purple. So we changed [into amber](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/dbada51), like an old terminal. Why amber? Nobody wrote it down.

It took us another day to try [the look of the house itself](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/bd84f1b), and three more minutes to find [its dark one](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/05cfc0d). That is how a new install opens now, and the costumes stay in the closet until you ask.

<p align="center">
<img src="docs/log-amber.webp" width="70%" alt="The app's settings twice: amber on black, and orange and white on dark blue">
<br><em>The settings in amber, and in the site's own dark.</em>
</p>

We also knocked a lot. The app could look for news every single minute. Then we thought about the server at the other end, and [five minutes became the fastest](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/0120919).

And there was the matter of the bell. The site has one, for its notifications. We had an icon for the forum, and it wandered. It was going to sit by the logo. Then [to the left of the bell](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/c7c520f). Then [at the bottom of the screen](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/d9bd6dd) on phones. Then [to the right of the bell](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/7963812), everywhere. By then we had grown bold, and the icon was going to [take over the bell's forum notifications](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/0d01280) too.

There was one problem. The site can't mark a single notification as read. To take ours out, we would have had to clear all of them.

We [left the bell alone](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/56956ce). Since then there is a rule: our alerts lie on top, they come off at any time, and the site's own never change because of them.

## A hat

The app's icon was a parrot. A pirate parrot, to be fair. It came from a whole pirate logo, with arrows and letters and a skull, and at the size of an icon all of that turned to mush. Only the parrot survived. Then the arrows [came back](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/978f0a6), because they are how people know the site.

Whenever we wanted more choice, we added a parrot, until the list was mostly one bird in different paint.

So we drew other things.\* A moon. A doubloon. A neon sign. Then it got complicated, because we also wanted icons that look like the website's own logo, and this app is not official. People should see what it belongs to. They should also see that it doesn't.

How do you draw that?

With a hat, it turns out. We took the shape of the logo and put a pirate hat on the coin. It is a disclaimer with a skull on it. [The big one in the dark hat](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/17fe190) is now the face of the whole thing.

The name went the same way. It was Bazaar Shell, and we wanted one that sounds less official. So we [added the name of the site to it](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/b1e4894), and two pluses. What the pluses stand for, nobody wrote down either.

<p align="center">
<img src="docs/log-coins.webp" width="90%" alt="Sketches of six round logos: three orange ones with a coin that wears a pirate hat, a dark blue one, a black one, and a cream one with a parrot">
<br><em>Sketches. We took the third. On the far right, the parrot makes its case one more time.</em>
</p>

## Weather

At first a theme was a set of colors. Then it snowed. The first snow was so faint that you could miss it, so we made [more of it](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/588bbc9).

The snow settles on things. It [gets deeper the longer you stay](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/ddf0920). You can roll it into a ball. And on some phones it didn't fall at all, which looked like a bug and wasn't one. People had switched off Android's animations, because that makes a phone feel faster. The phone was telling us: no movement, please.

The correct thing would have been to obey. But these people had picked a Christmas theme. We decided that they [wanted snow](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/0c513bc).

After that there was no stopping it. The camels of Silk Road learned [to walk](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/68b991c), both legs of a side together, as camels do. One theme had the frame of an old monitor around the page, and it was charming, and on phones it covered the edges of what you were trying to read. [It had to go](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/2417eb7).

<p align="center">
<img src="docs/log-monitor.webp" width="70%" alt="The Cypherpunk 1993 theme on a phone twice: with the frame of an old monitor that cuts off the letters at both sides, and without the frame">
<br><em>With the monitor, and without. On the left, look at the first letter of "Browse".</em>
</p>

Not everything got that far. Two themes about Monero never made it past the draft. One had piles of coins, and looked like a casino. The other was a mine, and looked like a mobile game.

## Barely there

When a listing has no photo, the site shows a gray box. It is the same gray box every time. We thought that we could do better than a gray box.

First it became [a camera](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/a0dd993). Seven cameras, in fact. Then we looked at what was behind the boxes, and about half of it was people offering work. A camera doesn't say much about a translator.

So every kind of listing got [a drawing of its own](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/01a9070), in color. A toolbox, a briefcase, a shop. Auctions got a gavel, and nobody could tell that it was a gavel, so they got [another one](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/023d98f).

Then we tried it with very little. Thin lines with an orange dot. Filled shapes with a dot. And a third set in plain gray, which we called barely there.

[Barely there](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/bbb8d3b) won. What was wrong with the orange dot, nobody wrote down. But this is how we replaced the gray box: with a box that has a few gray lines in it.

<p align="center">
<img src="docs/log-gray.webp" width="85%" alt="The same four listings without a photo, twice: with colorful drawings of a toolbox, a briefcase, a house and banknotes, and with thin gray line drawings of a bell, a briefcase, a house and a banknote">
<br><em>In color, and barely there. The listings are made up.</em>
</p>

## The film\*

Two of the new themes, Solarpunk and Lunarpunk, come from an essay and the film somebody made of it. We had an idea for them early on. Desert plants. Solar panels. Mushrooms that glow in the dark. It was a good idea.

Then we went through the film picture by picture.

There were no solar panels. There were no glowing mushrooms. The desert gets mentioned, but you never see it. Nearly all of it is black and white, cut out of paper, with one dark red that shows up when somebody gets hurt.

So we threw our good idea away and asked a different question: why is this film so strong? It wasn't the sun, and it wasn't the moon. It was that you can see the hand in it. Torn edges. Print dots. Figures that don't glide, they jump. We built that before anything else, and we drew all of it ourselves, because the film may not be reused.

<p align="center">
<img src="docs/log-punk.webp" width="75%" alt="Four moving strips of cut paper drawings: an eye over a cloud and a glass block, a sun with ragged rays, a dark moon, and flowers between trees at night">
<br><em>Our first rough version, Solarpunk on the left and Lunarpunk on the right. The drawings are ours.</em>
</p>

It happened again with Citizenfour, which shows the site as a leaked page in a hotel room at night. We had two rules for it: no face, and no seal of any agency. Then we filled the secret papers with jokes. One of them said that the disks were full of recipes and cats.

Then came a simple question: do these papers say anything real? They didn't. But there is a public record, from courts, from Congress, from the Justice Department. Now the papers quote that, word for word, for and against, with the source on each.

There was also a red blanket with somebody typing under it. It was open at the front, so that you could see in. It looked like a tent. We closed it. Now there is only a glow through the cloth, and the folds move.

<p align="center">
<img src="docs/log-blanket.webp" width="60%" alt="Two drawings of a red blanket over somebody with a laptop: one open at the front like a tent, one closed all around, with folds that move">
<br><em>Our first sketch, and the blanket now.</em>
</p>

## The cats\*

In this one, the page lies in a cardboard box, and cats have moved in.

The cardboard had a paw stamp, and arrows, and funny lines printed on the side. Apparently a box full of cats is not a joke that needs help. The box is plain now.

<p align="center">
<img src="docs/log-box.webp" width="80%" alt="Moving paper cats in a cardboard box, twice: with arrows, a paw stamp and the words Contents: 1 cup, 1 cat and Not for sale, and at night with no print at all. A black cat pushes a cup off the edge in both">
<br><em>The first version with our jokes, and the one without, at night. The cup falls in both.</em>
</p>

The mouse pointer was a paw, and that didn't last either. It became the red dot of a laser pointer, and the cats stare at it. Our first one had a white middle and a white ring. It was a very nice dot. It just wasn't a laser. A real one is only red, and it shimmers, because the light breaks on tiny bumps in the paint of the wall. So we drew that.

<p align="center">
<img src="docs/log-laser.webp" width="75%" alt="Three mouse pointers, enlarged: a cat's paw, a red dot with a white middle and a white ring, and a red dot in a shimmer of red speckles">
<br><em>The paw, the very nice dot, and the laser. Much bigger than in real life.</em>
</p>

And now that the dot was right, the cats were wrong. Only their eyes went after it. They had to learn to turn their heads.

<p align="center">
<img src="docs/log-cats.webp" width="90%" alt="The homepage in dark purple inside a cardboard box at night. Paper cats on the edges follow a red dot with their heads, and below they are shown up close">
<br><em>Cats at night, and the same cats up close. It comes with the next release. The listings are made up.</em>
</p>

## The icicle\*

Pointers have a way of changing their mind here. Silk Road had a camel, and [now](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/c3ba8fd) it has a dagger. Mr. Robot had a mask, and now it has a USB stick. Sovereign Individual had a crown, and the book is about people who don't need a king. It is a compass now.

Christmas night had a candy cane, and it was clumsy. We drew four others and liked the icicle. It did look a little like a paper plane. So we improved it. We gave it snow, and more icicles.

You may see where this is going. The simple one is back. It is darker now, because it is night there.

<p align="center">
<img src="docs/log-cursors.webp" width="90%" alt="Five sketches of mouse pointers: a shooting star, a light blue icicle, an arrow with a Santa hat, a red ornament, and a dark blue icicle">
<br><em>Sketches. The star, the hat and the ornament were dropped. On the right is the icicle that stayed.</em>
</p>

## Help that shouts

Our settings explained everything, at length. All of it was true, and together it was a wall.

So we made [a second look](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/d2052db), with short lines and small drawings, and hid it [in a corner for the curious](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/e4ef9bb). With the next release it is the one everybody starts with.

Short lines need somewhere to put the rest, and that is the little question mark beside them. Then we looked at the page, and the question marks stood out more than the settings. We set them next to each other at 60 and 70 percent see-through. We took 70.\* We also added a slider, in case we are wrong about that too.

<p align="center">
<img src="docs/log-marks.webp" width="55%" alt="A question mark in a circle beside a switch, three times on light and three times on dark, fainter each time">
<br><em>As it was, 60 percent, and 70.</em>
</p>

We also drew the settings as something much older. [Four times](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/b925c0e), in fact: an office PC from 1995, the setup screen of an old PC, a black and white desktop from 1984 and a handheld game from 1989. Our favorite was the office PC. Then we kept all four. What we left out are its buttons for Cancel and Apply, because only the look is old.

And once, we put small arrows behind the headings of the homepage, to show that you can press them. Nobody had asked for arrows. They are gone.\* The headings still work.

## Guessing\*

Some of what we built is about scams, and there the easy thing is to build something that points at people.

We thought about an app that guesses. It could guess what an ad is, in three strengths, and make it disappear. It could call everybody who joined within 30 days new. But the site doesn't say on which day you joined. It only says the month. So "new" means this month or the last one, and the mark for it is a small green sprout.

The app doesn't guess at ads either. It hides the same text from the same person, and the words you wrote down yourself, and then it says how many it hid, so that you can look.

To warn you about copied names, it has to know the real ones. There was a plan for that, with a job that would fetch a list every month. It was a fine plan. Then we noticed that every page you open already shows who has the badge. The app can just look. So it starts with a list and learns the rest by itself, on your device, and asks nobody.

In the end it came down to one line. What tells you something is on. What hides something is off, until you turn it on.

## The embarrassing part\*

People who care about privacy like to keep JavaScript off. We add quite a lot of it. So we went through all of it, file by file, and asked each one what it was doing there.

The extension was loading the drawings of every theme on every page. All of them. The camels, the snow, the tower. For everybody, and also for people who had never picked a theme in their life.

It was about 780 KB. Now it is under 300, and nothing looks different.

There is also a switch for those who want none of ours. We called it script-free mode, and then wondered who would read that and know which scripts. It is called JavaScript-free mode, and it says right there what stops working.

## Back to the fog\*

Which leaves the wheel, the truck and the forest.

They belong to The Zone, a theme that started with [photos of the real place](https://github.com/SoulReaver-SS/xmrbazaar-shell/commit/f123b06) around Chernobyl. They were good photos. They were also lookalikes: what we had in mind were three pictures from S.T.A.L.K.E.R. 2. So we put those in, and on a phone they didn't fit. The pictures are wide. A phone is tall. Fill the screen, and you lose three quarters of each. Show a whole one, and you are mostly looking at nothing.

All three were worth seeing, so we hung them all up, one below the other. That leaves two places where a sky runs into somebody's forest floor. This is where the fog came from. It was there to hide a seam.

It was beautiful fog. It was also in front of the pictures, and the pictures were the point.

So we took most of it away.

<p align="center">
<img src="docs/log-zone.webp" width="90%" alt="Four sketches of a phone with The Zone behind made up listings: a wheel cut off at the sides, a small wheel above an empty dark screen, three pictures with wide fog between them, and the same three with thin fog">
<br><em>Sketches, not the app. Cut off, mostly nothing, mostly fog, and the one we kept. Pictures: GSC Game World.</em>
</p>

Then somebody asked what it looks like on a computer. A computer screen is wide, like the pictures. We drew them side by side there, with fog, naturally. And then the better idea was the one without any: you get one of them, whole, and when you refresh, you get another.

<p align="center">
<img src="docs/log-zone-now.webp" width="90%" alt="The Zone on a phone, with the wheel, the truck and the forest below each other, and on a wide screen, where the wheel, the truck and the forest take turns">
<br><em>How it came out, with the next release. On the right, somebody keeps refreshing. The listings are made up. Pictures: GSC Game World.</em>
</p>

It would be nice to say that we had a method. Looking back, it is mostly the same thing over and over. We have an idea. We draw it. We add to it. Then we look at the real thing, or just look again, and take something away.

---

*The first days went by fast, and not every reason was written down. Where we don't know why, we say so or leave it out. And there is [the full history](https://github.com/SoulReaver-SS/xmrbazaar-shell/commits/main). Whose artwork we use, and under which license, is in [FEATURES.md](FEATURES.md#themes).*
