# Don't think the same as me

A party game for one big screen and everyone's phones. The admin secretly picks an answer. Pick a different one to score.

## Post it on GitHub

1. On github.com, click **+**, then **New repository**. Name it (for example `party-game`), choose **Public**, and click **Create repository**.
2. Click **uploading an existing file**. Open this folder on your computer, select **everything inside it**, and drag it onto the page. `index.html` must be at the top level, not inside another folder.
3. Click **Commit changes**.
4. Open **Settings**, then **Pages**. Under **Branch**, choose **main** and **/ (root)**, then click **Save**.
5. Wait a minute or two and refresh. Your link looks like `https://YOUR-NAME.github.io/party-game/`.

The QR codes use that link automatically.

## Play

1. Open the link on the big screen (laptop, TV or iPad) and click **Host on this screen**.
2. Players scan the QR code, or open the link and type the room code.
3. Click **Connect admin phone** and let only the admin scan that code. It shows the secret pick.
4. The admin taps **Start game**.

Players can pick a character, hat and glasses on their phones while they wait in the lobby. No two players can have the same character.

**No admin phone?** In Settings, Game mode, choose who makes the secret pick:

- **Admin on a phone:** scan the admin code. The keyboard works too.
- **Admin on this computer:** press 1 to 9 on the main screen's keyboard. Nothing shows on screen.
- **Random, no admin:** the computer picks by itself.

Keep the main screen's page open: it runs the game. If it closes by accident, open the link again and click **Reopen room**.

## Add or change characters

Open `js/characters.js`. Each line is one character:

```
# Category
## Group
Kiko | skin tan, hair spiky blue, eyes anime green, mouth grin, hat cap red
```

Add a line, save, and upload the file to GitHub again. Every name must be different. Hats and glasses that players choose replace the ones in the drawing.

To use a picture, put it in the `characters` folder and write `Kiko | image kiko.png`. Square pictures work best. Upload only pictures you made or are allowed to share, because anyone can see them.

Parts you can use (a color goes last):

- **head:** round, square, block, tall, wide, point, egg, jaw, star, ghost, bird, triangle, flame, box, cloud
- **hair:** short, anime, side, spiky, wild, long, bangs, longspiky, longside, wavy, bob, bobbangs, bun, buns, twin, pony, highpony, curly, longcurly, afro, mohawk, slick, widow, buzz, pomp, bowl, sides, tuft, flame, braids, braid, middle, over, dreads, topdreads, flat, quills, streak, halves
- **ears:** cat, bunny, mouse, bear, elf, dog, fox, pig, tube, horns, bull, ram, antenna, fins, human, little
- **eyes:** dot, big, anime, lash, angry, glow, mask, slit, closed, happy, sleepy, tired, one, goggle, square, none, huge, four, hollow
- **mouth:** smile, flat, frown, smirk, small, open, grin, teeth, fang, fangs, lips, o, tongue, jagged, buck, none
- **hat:** cowboy, crown, party, tophat, cap, beanie, wizard, chef, santa, pirate, sombrero, headphones, halo, propeller, flowers, grad, bunny, cat, viking, hardhat, straw, laurel, bow, frog, sprout, tiara, witch
- **glass:** round, square, shades, aviator, heart, star, cateye, threed, monocle, pixel, ski, patch, disguise, visor
- **Details:** mask, half, cowl, split, top, bottom, plate, hood, face, muzzle, patches, patch1, stripes, spots, cracks, stubble, beard, beardlong, goatee, tache, handlebar, brows, mono, nose, bignose, longnose, snout, pignose, beak, pea, whiskers, marks, cheeks, freckles, war, tears, scar, scars, burn, mark, gem, sigil, painted, band, bandana, circlet, wings, helm, crest, earrings, tassels, bow, flower, clip, tusks, petals, leaves, tail, visor, slot, grill, skull, tie, buzz, streak, dreads, topdreads, tuft, fins, spikes, tentacles, mane, wrinkles, sideburns
- **Colors:** pale, peach, tan, brown, dark, black, white, cream, gray, silver, steel, red, maroon, crimson, orange, amber, yellow, gold, blond, lime, green, forest, mint, teal, cyan, sky, blue, navy, indigo, purple, lilac, violet, pink, rose, hot, chestnut, cocoa, auburn, ginger, sand, olive, or a code like `#ff8800`

## Add your own music

- **On one computer:** Settings, Music, Add a song. It stays in that browser.
- **For the website:** upload songs to the `music` folder, then list the file names in `music/playlist.json`, for example `["party.mp3", "drumroll.mp3"]`. They appear in the Music settings.

Anyone can download files in a public repository, so only upload music you are allowed to share.

## The ending

After the last round, the main screen and the phones keep the result secret. Tap **Announce the winners** to start the drum roll: 3rd place, 2nd place, then the winner. Tied players share a place. **Skip to the results** ends it early.

To try out settings before a party, use the test lab website (the `party-game-simulator` folder).

## Move your categories to another computer

Settings, Categories, Edit as text. Copy the text and paste it into the same place on the other computer.
To change the list everyone starts with, edit `js/categories.js`.

## Good to know

- Phones and the main screen talk through free public message relays (listed in `js/config.js`). Messages are encrypted, but these relays are run by others and come with no guarantee. The game uses several at once in case one is down.
- Some school or office Wi-Fi blocks these relays. Mobile data or a hotspot gets around that.
- Fonts are Bricolage Grotesque and Figtree, both free under the SIL Open Font License.
