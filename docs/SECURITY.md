# Security

What Skald protects, from whom, and which rules a change must keep. It is written for people and for Claude: when a change
touches one of the doors below, check it against this page; when it does not, there is no need for extra caution.

This repository is public and `docs/` is also served as a website. Nothing private goes in this file.

## What Skald is

A World of Warcraft addon in Lua, and a static web page (the Reader). There is no server, no account and no database of ours.
The game's client already keeps an addon away from the player's files, the network and the game password.

What is worth protecting:

1. **The diary.** Months of play in `SkaldCharDB`, on the player's disk, with no copy unless the player makes one. Losing it
   is the worst thing a mistake of ours can do to a player.
2. **The player's words and the names around them.** Personal notes, companions, guild. They leave the game only when the
   player sends or copies them.
3. **The release.** A bad file on CurseForge reaches every player who updates.
4. **The rights of others.** The game's own text (`dev/lore/`) must never be published here.

## The doors: where outside data comes in

| Door | Who can write to it | Trusted? |
|---|---|---|
| Addon messages (`CHAT_MSG_ADDON`, prefix `SKALD1`) | any player who can reach the character, not only the guild | no |
| `/skald restore` | whoever wrote the text the player pastes | no |
| The Reader page | whoever wrote the text the player pastes | no |
| Values given by the game's client | the game | yes, but they can be missing or withheld ("secret") |
| Pull requests, issues, npm packages, GitHub Actions | anyone | no |

### Messages from other players (`Comms.lua`, `Chronicle.lua`, `ChronicleTab.lua`)

Sharing is on by default: a character in a guild listens. Nothing is sent without a click on Share or a send command.

Rules to keep:

- **The author is the sender the game reports**, never a name inside the message.
- **Never run what arrives.** It is parsed by `Backup.Deserialize`. No `load`, `loadstring` or `RunScript` on outside data.
- **Everything passes `Chronicle.Sanitize`** before it is kept or shown: known fields only, with types, ranges and counts.
  A new field needs its own line there.
- **Text from others passes `Chronicle.CleanText`**, which removes the bar `|`. In the game's text boxes a bar starts a code
  (a colour, a link, a picture), so a raw one lets a stranger forge what the player sees.
- **Every table that grows has a ceiling**: size, chunks, half-received messages, messages per sender, contributions kept.
- **A full guild book takes from the author who has the most in it**, never by the claimed date alone, so that one player
  cannot push the others out.
- **Only the guild channel fills the guild's book**, and nothing received ever writes or changes a page of the diary. What
  comes on another channel goes to the log only, never to the player's chat.
- **Sending is the player's act.** A new field that leaves the game, above all a name, must be shown before it is sent.

Known gaps, accepted for now because the harm is noise or a lost shared chapter, never the diary:

- The dates are the ones the author claims. A guild member can put a chapter in the future, at the top of the book.
- Every contribution heard on the guild channel prints a line in the chat, up to the limit of messages per sender.
- The checksum finds damage, not forgery. A guild member can claim a boss they never killed.

### Restoring a backup (`Backup.lua`)

Rules to keep:

- The text is **data, never code**: a hand-written parser, with limits of depth and size.
- Checksums, types and structure are checked **on a candidate**, before the diary in use is touched.
- It is restored only on the character it came from, and **the diary replaced is always kept** as an undo copy
  (`/skald restore undo`).
- A checksum is not a signature. A text made by someone else can be accepted, so a player should restore only their own backup.

### The Reader (`docs/reader`)

Everything happens in the browser and the diary is never uploaded. Rules to keep:

- **No sending**: no `fetch`, no analytics, no scripts, fonts or images from other sites.
- **No pasted text as HTML.** Text goes in as text; `innerHTML` is used only to empty an element.
- **Links are built, not copied**: a fixed address and an id made only of digits.
- `localStorage` keeps the sound choice and nothing of the diary.

A click on a quest or an item opens Wowhead, which then learns that id. That is the only thing that leaves the page.

### Values from the game

The Forever client withholds some values. Read them with `Safe()` and leave the fact out when it is missing: never guess, and
never look for a way around what the client hides.

## Protecting the diary from ourselves

A bug is a likelier danger to the diary than an attacker.

- A new key of the character goes in `K.DIARY_STATE`, or it is lost or mixed up when the diary is archived.
- Pages are never dropped without the player's explicit consent (`/skald retention`); favourites and notes are always kept.
- A change of the saved format needs a regression that starts from an old diary.

## The release

Pushing any tag that starts with `v` publishes on CurseForge once the checks pass. The tag is the button.

- **Only the owner decides to publish**, and picks the number. Claude, a routine or a workflow never creates or pushes a
  `v*` tag without that decision.
- `CF_API_KEY` lives only in the GitHub Actions secrets and is given only to the `release` job. It never appears in a file, a
  command or a log, and never reaches the job that runs on pull requests.
- A change in `.github/workflows/`, `.pkgmeta` or the dependencies of `dev/tools` is a change of the release: review it as such.
- Tools are installed with `npm ci`, from the lock file.
- The actions are pinned by commit, with the version in a comment, so a tag moved by someone else changes nothing here. To
  update one, read what changed in it first.

## What never goes in the repository

- `dev/lore/`: text that belongs to the game (it is in `.gitignore`).
- Tokens and keys of any kind.
- `SavedVariables` files or exports of a real diary: they hold the names and notes of real players. Tests use invented ones.

## What Claude may do without asking

- **Free:** read everything, run `checks.js`, the simulator and the other tools, edit code, texts and docs on a work branch.
- **Ask first:** publish or push a tag, change the release workflow or its secrets, send a new kind of data to other players,
  change the format of the saved diary, copy files into the game folder.
- **Never:** run outside data as code, send the diary anywhere, commit what is listed above.

## Out of scope

- Someone with access to the player's computer: they can already read and change the saved files.
- Cheating in one's own diary. It is a diary, not a ranking.
- Faults of the game's client, of CurseForge, of GitHub or of other addons.

## Reporting a problem

Open an issue on GitHub saying that you found a security problem and in which part, **without the details**, and the author
will arrange how to receive them. Never paste your diary or your saved files in an issue.
