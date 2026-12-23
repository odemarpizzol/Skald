# Changelog

## 1.4.0

- **A run through a dungeon, summed up**: about ten minutes after you leave a dungeon or raid, a page tells how it went: the bosses felled, your falls, the times the whole group fell, the time inside and who was with you. Walking out as a spirit and back in does not end the run
- A dungeon is no longer written a second time as a new land when your spirit leaves it, and a new land is no longer missed right after a door
- The reminder on returning to the game shows the right level after a session in which you levelled up
- A new diary no longer opens with the goal of a friendly faction that every character starts with
- Portuguese: the right article before the Stockade, the Excavation Site and other places
- Seen only in the simulation so far: please report what looks wrong

## 1.3.2

- **A key to open and close the book**: set it in the game's Key Bindings, in its own Skald section. It does the same as typing `/skald` (asked for on CurseForge)

## 1.3.1

- **Empty pages invite instead of staying blank**: an empty diary, a search with no results, a Chronicle with no expedition yet and the Arena each open with a title and a line saying what to do next
- **The Guild Chronicle reads better**: long memories and long boss lists scroll inside their own section, each signature stays right under its words, facing chapters open on the same line, a chapter alone gets a larger sketch, and the review always belongs to the chapter on the page
- **One heading for every page**: the same title, caption and flourish everywhere, with long translated titles fitted without shrinking the next one
- The Index card and the day summaries read as a table (labels left, values in their own column); the Bard's page is rearranged so the hearth, song, buttons and volume no longer crowd each other, and it says plainly when the game's music is off
- Goals, the map tab and the PvP tab fit long names and descriptions in every language; the second page of battlegrounds no longer keeps rows from the first
- Seen only in the simulation so far: please report what looks wrong

## 1.3.0

- **The Guild Chronicle is a real book now.** With a guild, the Chronicle tab shows the chapters your guild shared: the map of the dungeon, the bosses, how many accounts keep it, and the memories written by each author. Sharing is on by default (it only listens and shows the book; nothing is sent until you press Share); `/skald chronicle share off` turns it off and is remembered
- **Contents page**: the first spread lists your expeditions (newest first, with what became of each: waiting for you, shared, kept for me, dismissed) and the guild's chapters. Click an expedition to share or keep it, older ones too; click a chapter to read it. The corners of the book turn to the chapters
- **A notice after each dungeon** (out of the instance and out of combat) tells you an expedition is ready for the Chronicle; clicking it opens the tab on that expedition. Once per expedition
- **Before sharing** the page shows exactly what will be sent: the place, the time, every boss and the names that will appear. Share, Keep for me or Dismiss; a shared or kept expedition gets its own stamp
- **Seven new feats** in Company: share 1, 5 and 15 expeditions, share 5 with a memory written, 5 and 20 chapters in the guild's book, and a secret one
- **A common look for the tabs**: title, italic caption and flourish at the top of every page; Journeys reads with the type and hour above each page; the Index card shows the map with the region's totals; the Cartographer fits two rows of maps. Page numbers stay in Journeys and the Saga
- **The Saga reads evenly**: the same spacing between every line of a paragraph (it jumped where the text went round the drop cap and the sketches), the drop cap closer to its word, and the titles of facing pages level
- Web Reader: new entry page and the same reading layout as the book
- Seen in the game: the Chronicle between two players of one guild (outside instances and combat), the live book and the Saga pages. The contents page, the notice and the feats have only been run in the simulation so far: please report what you see

## 1.2.1

- **Guild Chronicle sharing, first step** (off until you turn it on): `/skald chronicle share on` lets this character hear the contributions of its guild, and `/skald chronicle send` shares your last dungeon with bosses on the guild channel. Each guild has one book for all your characters in it; a copy that arrives twice changes nothing, a newer revision replaces the older, and nothing heard on a group channel is kept. `/skald chronicle status` shows what was sent and kept. The Chronicle tab still shows its demo: reading the shared chapters in the book comes next
- `/skald chronicle send echo` tests sharing alone: the copy of your own message that the guild channel sends back goes to a separate test book, never to the guild's (`/skald chronicle echo clear` empties it)
- Seen in the game so far: sending and the echo coming back on the guild channel, outside instances and combat. Not yet between two players nor inside a dungeon or a fight: please report what you see

## 1.2.0

- **The PvP tab is a war chronicle in three parts**: Open world, Battlegrounds and Arena, with links at the top and the corners of the book turning through the lands and fields. The open world counts your honorable kills and honor by zone, read from the game's own count (battlegrounds keep their own record), with the map of the zone you pick. Arena has its page but no records yet
- **Blood debts**: a player of the other faction who kills you is remembered as a rival; defeat the same player later and the debt is settled and the revenge written in the diary. Kept in the history, told in every language, found by Search and shown in the web Reader
- **Journeys and the Saga** carry matching laurels and page numbers; the cover and the utility tabs no longer show decorative folios, page corners stay in step when filters change, and the Bard and Search keep room above the foot of the page
- **Errors are kept with the date and the version**: `/skald errors` lists them (the same one again is counted, at most twenty), `/skald errors clear` empties the list
- The PvP probes (`/skald probe kills`) no longer trigger the game's "action blocked" window in Forever and stay quiet in the chat
- All of this has only been seen in a simulation so far: please report what looks wrong

## 1.1.1

- **Map markers give way to quests**: when a Skald marker sits on a marker of the game or of another addon (a quest, a flight master, Questie...), the Skald one now steps back, faded underneath so the quest stays clear; hover it and it comes back. The Atlas tab has a new row, "Where another marker stands", to fade it (default), hide it, or keep it as before. Thanks to the player who asked for it. Only seen in a simulation so far: please report what looks wrong
- **The PvP tab shows itself on a PvP server** in the Forever client, which tells addons the kind of server through its game rules; elsewhere it still appears with your first battleground or with `/skald pvp on`
- `/skald pvp off` now hides the PvP tab even after a battleground has been recorded

## 1.1.0

- **German** (deDE): the whole diary, the Saga, the quest stories, every tab and the web Reader, with 2,630 lines for the pages. German place names take their article and case ("im Brachland", "in den Sümpfen des Elends", "auf der Höllenfeuerhalbinsel", "im Scharlachroten Kloster"); professions and pet families are recognised on old pages, and instance names follow the client (Forever or Burning Crusade). Checked with a grammar tool, not yet by a native speaker nor seen in the German client: please report what reads wrong
- **Places take the right article in every language**: Portuguese and French now know the zone names the client really uses ("nos Sertões", "no Cárcere", "au Bois de la Pénombre", "à l'Ile de Brume-azur"), English writes "in the Barrens", battlegrounds and reunions are told with their articles too, and French elides names ("la chute d'Edwin VanCleef", "qu'Onyxia")
- **Lands in the plural read right**: Portuguese and French place lines no longer make the land the subject of a verb ("Os Sertões: ali eu caí" instead of "Os Sertões me levou")
- Language fixes found with a grammar checker in all five languages: French feminine forms ("craintive", "maligne") and spacing, Portuguese Bard titles and two quest stories that still had English names, a Spanish agreement

## 1.0.8

- **World-map markers keep their size with OpenMap**: OpenMap zooms by scaling the whole map, so the Skald markers grew into giant medallions. They now keep their size on the screen at any zoom, stay where they were, group by what is under the zoom, and sit above the OpenMap art. OpenMap's menu has a "Show markers on the world map" switch for them. Without OpenMap nothing changes. Only seen in a simulation so far: please report what looks wrong
- **A crowded map marker opens a compact wheel**: hover it to see the event types with their counts, click a type to list its memories with a short title and time; hovering one shows the whole memory and clicking opens its page. Only seen in a simulation so far: please report what looks wrong
- **Guild Chronicle preview** (a look at what is coming, nothing is shared or sent): `/skald chronicle demo` opens a tab with a made-up chapter of an expedition (the hand-drawn map, the crest, the bosses told once however many players tell them), two signed memories and the preview a player would see before sharing; `/skald chronicle off` hides it. Four new pictures (crest, divider, author seal, state marks)

## 1.0.7

- **The Saga is refined**: smaller drop caps in a plainer letter, quieter dividers, text that takes the full width of the page again below an illustration, and chapters laid out in measured pairs between the opening and closing pages. The web Reader uses the same drop-cap style
- **Portuguese Saga paragraphs revised**: they keep the voice of the diary and no longer repeat the level at the close; a death is no longer told as a visit to the spirit healer; Clareiras de Tirisfal takes its article
- Saga highlights keep counted phrases and hyphenated names together, and a highlighted number can no longer break a colour code (seen in dark mode)

## 1.0.6

- **Dark mode** (Settings, Style, next to the ink): charcoal pages, ivory lettering and antique-gold headings, applied at once and remembered. It is off by default, your paper, ink and cover choices are kept, and the pictures and maps keep their art. The web Reader opens the diary in the same look when the export carries it. It has only been seen in a simulation so far: please report what looks wrong
- **The Portuguese texts were reviewed**: spelling, agreement, verbs and articles in 268 lines of the diary, the Saga, the quest stories, the goals and the Reader; places now take their article ("na Ilha Névoa Lazúli", "no Vale Ammen") in flight pages and in the notices of memories

## 1.0.5

- **Weather pages work now**: the game answers the weather as one table (type and strength), which the diary read as a list, so no weather page had ever been written. Rain, snow or a sandstorm strong enough is written again (at most one every 45 minutes), seen in a real session. Two phrases of the Portuguese weather asides were mended
- **Trade materials stop making "a good find" pages**: ore, herbs, leather, cloth and gems that are not epic no longer write a page of their own (gear and recipes are unchanged)
- **Ground for the shared guild chronicle** (nothing to see in the book yet): the channel between Skald users with its queue, the data of a chapter told by several players, and tests that send nothing. Boss pages keep the id of the encounter and of the instance, so that chapters can be put together later
- New tests for the developer: `/skald probe guild` (who of the group is of your guild, counts only) and `/skald probe weather` (what the game answers about the weather); both only read, and show in `/skald report`

## 1.0.4

- **The Bard is redrawn as a songbook**: seals above the six numbered songs, a handwritten line at the foot of the left page, and the title, the new hearth picture (with the instrument in it) and the controls centred on the right page. Long song names fit the space
- **Playlists by side**: choose All, Alliance or Horde under the list. The list, next, before, Shuffle and the end of each song keep to it (the music of the lands belongs to both sides); the choice is kept
- Labels in English, Brazilian Portuguese and French; the details of the game's music volume are on hover
- **Spanish (esES and esMX)**: the diary, the Saga, the hand-written quest stories, the tabs, the Atlas, the Cartographer and the web Reader now speak Spanish, with the client's own names for lands, dungeons and pets. One shared text serves Spain and Latin America; it has not had a native reviewer yet

## 1.0.3

- **Map markers go to the right page.** A click on a marker used to land on the last page of the book when the book was shut (the book was shown after the page was chosen, and opening it goes to the newest day). It now opens the page you asked for, also from the Search tab
- A marker of a trade page (Cooking, Mining, Tailoring...) shows the picture of that trade, as the book does; a trade without one keeps the generic picture
- A marker that holds several pages opens the page of its picture first, and each further click goes to the next one; the tooltip begins with that page and says which of how many ("2/5"). A page the book does not show is said, not replaced by another
- **Test of talking between Skald users** (for the shared chronicle, which is only a plan): `/skald probe comms` sends one tiny message to the group, the guild or a player (`/skald probe comms Name-Realm`). The channel is registered at the login, and the last 20 Skald messages heard are listed in `/skald report` with the place, the fight and the boss at that moment, never with a name. Nothing is sent unless you type the command

## 1.0.2

- **A dungeon is told by the id of the instance**: its name follows the language of the client (the Hall of Thanes, the Deadmines...), also on pages written before; a dungeon whose inside is named like the land outside it (the Deadmines) now gets its page at the door, and a reload inside an instance writes it and marks it for the Cartographer
- The inn of a "home" page is told in the city of its map when the language has changed since it was written
- **The export window is redrawn** in the look of the book: a summary of pages and parts, a Select text button (the text is no longer selected on its own), the Reader address and a note that nothing leaves your computer; it fits small screens
- The Reader export keeps the whole text of each page (it was cut at 700 characters) and brings the day of each page, the style of the book and the Saga art; older Readers still open it. A part holds 48,000 characters instead of 16,000, so most diaries are one part
- **The web Reader is new**: the paper of the book (clean, old, travel, war), the days, the Saga chapters with their pictures and a decorative title font (OFL)

## 1.0.1

- First stable version. A file labelled 1.0.0 went out by mistake with the old 0.49.3 contents and was withdrawn; this version replaces it
- **Maps of 44 instances in the Cartographer** (dungeons, raids and battlegrounds), including every new Forever dungeon (Ruins of Lordaeron, Excavation Site: Wetlands, City of Dalaran, The Drowned City, Krol'dok Stronghold, Alcaz Prison, Blackmaw Hold, The Shaper's Terrace) and the new battlegrounds (Battle for Gilneas, Darkspear Islands); the Index draws the map of the instance you stand in
- **Weather pages**: rain, snow or a sandstorm strong enough is written (at most one every 45 minutes), with an icon and lines of their own
- The diary warns near **5,000 pages** and keeps every page until you accept the limit (`/skald retention`); favourites and notes are never removed
- Restoring and undoing a backup are safe: a failure puts both diaries back as they were
- Old pages follow the voice you choose; going back to the first voice brings the first wording back
- The Bard has new hand-inked art (lute, hearth, staff, rising notes); the equaliser picture is gone; the stop button shows Stop
- Stricter checks of the pictures and of the tools; checks also run on every push

## 0.50.0-beta

- **Dungeons, raids and battlegrounds in the Cartographer**: three groups of their own, in colour for those the character has entered (the Hall of Thanes included); groups of up to four maps are shown large, two to a page
- The Index page draws the map of the dungeon, raid or battleground when you stand in it
- **Weather pages**: rain, snow or a sandstorm strong enough is written in the diary (read from the game, at most one every 45 minutes), with lines of their own and a new icon, in English, Portuguese and French
- The Bard has new hand-inked art: lute, hearth, staff, floating notes and equaliser

## 0.49.4-beta

- **Levels the game never announced** (a level gained while a quest was handed in, or while the book was not ready) are written afterwards, in their place among the pages, dated to their day and without a notice
- Four Teldrassil quests (healing, rescue, seed delivery and the hippogryph journey) have stories of their own in English, Portuguese and French; Portuguese grammar: crafting, Eluna's name, the night elf guardian's gender, "ao Terraço"
- The light of the hour is told with eight lines instead of three and drawn by the minute, so one evening does not repeat the same scene
- A standing or a companion a new character already has in its first minutes no longer writes a page for a goal
- The work after login is split into small steps (one task per turn, paused in combat, never delaying the recording of events), so the game stalls less when the diary starts
- Goals prefer the game's own kill counter over XP estimates; daily kill totals that are estimates say so; kills across zone or loading boundaries are no longer given to the zone of arrival; lore captures keep the character and the language

## 0.49.3-beta

- Maps of the lands that only the Forever client has, hand-drawn in ink and wash like the others: Mount Hyjal, Shen'dralas and River Paths (the card of the Index and the Cartographer show them there; other clients do not have these lands and leave them out)

## 0.49.2-beta

- **Saga**: the Epilogue has a page of its own with a closing picture (a road that fades into the hills, a quill left beside it); a chapter alone on its page tells its text above and its picture below, like the Epilogue; the chapters Thrones Toppled, The Falls and Company have an ink sketch of their own, and the scroll sketch is drawn a little smaller
- The Cartographer tab is named "Charts" in English and "Cartes" in French, so the name fits the button (the page keeps its title)

## 0.49.1-beta

- Map art: Stormwind now has the sea and the harbour on its left, as in the game, and the maps of Molten Core, Onyxia, the Ruins of Ahn'Qiraj and Scholomance lost some stray transparency

## 0.49.0-beta

- **PvP** tab (JxJ in Portuguese, JcJ in French): a war chronicle of your battlegrounds, with the victories and defeats in all and by field, the newest matches (a click opens the page in the book), a line of the diary that moves on with each match and the game's own count of honorable kills when the client keeps one. It shows itself once a battleground is written, on any type of realm; `/skald pvp on|off|auto` decides it for the realm you are on, at once. `/skald pvp demo` draws it with example numbers, to see it before a match. The open world and arenas are not told yet; `/skald probe realm` lists what the client says about the realm, for the next step
- The book: the foot of the leather cover now meets the foot of the book (the page no longer looks larger than the book at the bottom), and the gold corners are no longer cut by the dark square behind each page
- Cartographer: the fourth row of maps ends above the page corner instead of under it

## 0.48.1-beta

- A line no longer comes back within ten pages of the same kind: the diary draws each page's line from those not told lately (the last ten at least, up to thirty in the big pools, kept as numbers, never the text), counting the lines that two pools share, and a race or class pool that has just been used up hands the page to the common pool of the kind. Measured on a long climb: a line coming back within ten pages went from 3 to 18 pages in a hundred to none (quests, deaths, levels and bosses)
- Some curated quest lines no longer assume a male narrator, a French "liche" is now feminine, the 500 lb of chicken reads as about 227 kg, and a few hunter lines sound more natural

## 0.48.0-beta

- **Cartographer**, a new tab: the hand-drawn maps of the lands and cities as a collection, in colour where the diary has seen the character stand and faded where not yet (sixteen to a spread, the corners of the book turn the pages), with a footprint stamp on the lands walked, an album frame round each map and a seal at its title. A click on a land you have walked opens its map with the quests, the creatures and the pages of the diary written there
- Settings, Options: Export and Burn are brass plates like the other buttons (the Burn one wine-red), and the buttons that cannot be used yet are easier to read

## 0.47.1-beta

- Credits: the quests-per-land table that travels with Skald names QuestDB (MIT) and CMaNGOS in its header
- A failure in the checks Skald makes a few seconds after login is now kept in the error list (`/skald report`) instead of vanishing
- The table of quests per land is smaller (Forever shares the one of Vanilla)

## 0.47.0-beta

- **Our own maps of the capital cities** on the Index: Stormwind, Ironforge, Darnassus, Orgrimmar, Thunder Bluff and Undercity, and the Exodar, Silvermoon and Shattrath of the Anniversary client, hand-drawn in ink and wash like the lands
- The Index no longer stops the game for a moment the first time it is opened after logging in: the count of quests of each land now comes from a table that ships with Skald (no walk over every quest of QuestDB, which took over half a second), and the pictures of the map are read a few seconds after you arrive somewhere
- `/skald perf` (a developer tool): times opening the book and each tab, and says which step makes a long frame (over 50 ms), to find what is slow in the game
- The count of quests of each land also works without the QuestDB addon installed (the table travels with Skald; it is made from QuestDB's data)

## 0.46.0-beta

- **Maps of dungeons, raids and battlegrounds, drawn and waiting:** thirty hand-drawn maps (the four battlegrounds, nineteen dungeons and seven raids of the old world) travel in the package, listed by the number of the instance; the Index does not show them yet, that comes once the numbers are checked in the game
- `/skald probe maps` also says, inside a dungeon, a raid, a battleground or an arena, what the game calls it (name, instance id, kind, difficulty) and the type of its map

## 0.45.0-beta

- **The map on the Index** is drawn like an old map and not like a window: the part you have not found is faint, the regions found are darker, and the borders melt into the page (no dark frame, no hard blocks)
- **Our own maps on the Index** for the starting zones of the old races (Elwynn Forest, Dun Morogh, Teldrassil, Durotar, Mulgore, Tirisfal Glades) and of the Blood Elves and the Draenei of the Anniversary client (Eversong Woods, Azuremyst Isle), and for forty-four of the lands that follow, from Westfall to Shadowmoon Valley (Westfall, Loch Modan, Darkshore, Silverpine, the Barrens, Redridge, Duskwood, the Wetlands, Ashenvale, Hillsbrad, Stonetalon, Thousand Needles, Dustwallow, Desolace, Feralas, Arathi, Alterac, the Badlands, the Swamp of Sorrows, the Hinterlands, Stranglethorn, Tanaris, Un'Goro, Azshara, Felwood, Winterspring, Silithus, Moonglade, the Searing Gorge, the Burning Steppes, the Blasted Lands, Deadwind Pass, both Plaguelands, and the ten lands of Outland and the Burning Crusade), hand-drawn in ink and wash to match the book, with small corners and a compass rose; the other zones keep the map of the game, faded into the page. The regions found show in the count of the card, no longer on the map
- **Fix:** a page whose phrase already names a time of the day ("I am stronger than I was this morning") no longer gets the line that sets the scene after it ("Dusk was settling over the land"), which could tell another hour
- `/skald probe maps` (a developer tool): says the number of the map under the player and the name the game gives each hand-drawn map of the Index, to check the numbers of the table before a new map is added

## 0.44.0-beta

- **Battlegrounds:** a match won or lost becomes a page of its own (Darkspear Islands and the older fields), in English, Portuguese and French; three new goals for matches won (1, 10 and 50). Diaries that are already past them mark them quietly. The page is found under "Battles" in Search and shows in the Reader. (Not seen in a real Forever match yet.)
- **Battlegrounds, art:** the page of a battleground has its own icon (two crossed war banners) and its own doodle at the foot of a day (a banner)
- **Skyborne:** Forever's new race has lines of its own for new lands, levels and falls, from Blizzard's own account of it only: the shen'dorei, the pact with the wind spirits and their vanishing, and each side its voice (the Windshapers of the Horde, of the gift of skysight; the High Order of the Alliance, of the arcane and the scholars of Eldre'Thalas), with lines of the voice "Of My People" for both; and the Saga names the isle where a Skyborne character was born (the map is kept when the diary sees the character at level 1 or 2)
- **Forever:** a boss whose outcome or id the game withholds from addons in a fight, and a loot line it withholds, are skipped quietly instead of raising an error in the chat
- **Forever:** the zone card counts the quests "for the Alliance" or "for the Horde" for a Skyborne character (the quest data only knows the eight old races)
- `/skald probe events` (a developer tool): counts every event the client fires and keeps the payload of the ones with a new-looking name (camps, Legacy, PvP...), for a report; `/skald probe events list` shows them, `/skald probe events off` stops it
- **Lore of Forever:** in the Forever client the Bard leaves out the six pieces of a later time (Outland, Eversong, Azuremyst); the other clients keep all 33. A check now fails if any text of the diary names something of a later time (Pandaria, the Cataclysm, Outland, Garrosh...)
- **A new voice, "Of My People"** (Style tab), the voice of a first install: your race speaks (the time of Forever: Thrall's new Horde, the Forsaken free of the Lich King, Hyjal and the immortality given up, lost Gnomeregan, the Darkspear, the Earth Mother...), with no number of level and no points on the pages. A level is told in the words of your people (eight races, and a plain set for the others), a new land or a fall in the voice of your race three times in four. Choosing it tells the old level pages again. Whoever already had Skald keeps the voice they chose. The pools of new lands for each race go from 3 to 8 lines
- **Fix, the birthplace of a new race:** the game can answer with the map of the continent (Kalimdor) in the first seconds after the login, and that was kept as the place of birth ("born in Kalimdor, in Azeroth"); now only a zone is kept, a continent kept before is dropped, and the look repeats (zone change, every minute, a few seconds after the login) while the character is at level 1 or 2
- **Fix, quest titles in a client that is not English:** when the game gave no title for a quest already handed in, the page told the English title of QuestDB ("You Survived!") instead of the one written down in the client's language; QuestDB is now used for the title only in an English client
- **Portuguese, names of places with their article:** the pages of a new land, a fall, a rising, the hearth and a dungeon, and the opening of the Saga, say "na Ilha Névoa Lazúli", "no Vale Ammen", "às Planícies Áridas" instead of "Em Ilha Névoa Lazúli"; the article and the contraction (na/no, da/do, à/ao, pela/pelo) follow the first word of the name when it is a noun of a place, and a name with none (Durotar, Orgrimmar) is left as it was. French is not done yet
- **The voice "Of My People", quests:** a quest done is told, about a third of the time, with the lines of one's people (eight lines for each of the eight old races, in the three languages: Stormwind raised stone by stone, the Forsaken free of the Lich King, Thrall's new Horde, the Earth Mother, the Darkspear, Gnomeregan lost, the dwarves' ancestors, Hyjal and Elune); the highest seals, the chains and the hand-written stories keep their own telling, and a race with no lines of its own tells the quest as usual
- **Fix:** the same phrase of a goal could come back within five pages when two goals had different seals; and the line of a rising from the dead ended too dry ("I live." is now "I am back.")
- **The Draenei and the Blood Elves** (the Anniversary client, the Burning Crusade) have the voice of their people in "Of My People": for a land, a fall, a rising level and a quest, eight lines each in the three languages (the Exodar fallen on Azuremyst Isle, the Naaru, Velen and the exile; Silvermoon, the Sunwell lost, the Scourge, the thirst for magic). They exist only for that client; in Forever nobody is of these races, and the lore check of the project is now by era
- **The Burning Crusade (Anniversary client), three gaps closed:** **Jewelcrafting** is a profession the diary knows (its lines in the three languages and its own icon, a sapphire in gold claws beside a jeweller's loupe); the **level cap** is read from the client, so with a cap of seventy there is a goal for level 70 ("Two Worlds Under My Boots"), sixty is no longer called the top of the world (the goal and the end of the Saga say so) and the end of the Saga names the level it reached; and **mounts** are counted from the companions of the game (there is no mount journal), so the Collection goals are listed and a mount learned is a page (not seen in the Anniversary client yet)
- `/skald probe lore` (a developer tool): keeps the texts the game tells (a quest offered, asked about and handed in, a talk, what a creature says, a book) with who told them and where, up to 800, in the saved variables; `/skald probe lore list` counts them, `off` stops it and `clear` erases them. `dev/tools/lore_extract.js` turns the saved file into text to read
- **Fix, the markers of the diary on the world map:** with the frames of the map at level 2000 and over (the Anniversary client, with the RestedXP Guides on the same map) and none of the game's small pins to go by, the markers were drawn at level 603, under the layers of the map: the tooltip showed and the marker did not. They are now put above those layers (and still under the game's own small pins). `/skatlas debug` arms itself when the map is shut (open the map, wait, shut it) and lists the frames of the map
- **Fix, `/skald probe`:** a word no probe knew (a typo such as `/skald probe list`) turned the old calibration probe on; now it says what the probes are, and only the plain command, `on` and `off` change it
- **The first steps of each race:** the first land of a new character (level one or two) is told with lines about the starting area of its people, eight in each of the three languages for each of the eight old races and for the Draenei and the Blood Elves of the Anniversary client (the Valley of Trials for orcs and trolls, Northshire's vineyards, the snows of Coldridge, the violet twilight of Shadowglen, the grasslands and the rites of the Earth Mother, the waking of a Forsaken among the gravestones); they name no one but the place the game itself names
- **Fix, Blood Elf in Portuguese:** the Sunwell is "Nascente do Sol" and the Farstriders "vanguardeiros", as the game says
- **More variety in a long journey:** the pools that came back too soon are wider (measured with `dev/tools/variety.js` on a climb of 700 quests, 100 falls, 60 levels and 150 bosses): the plain boss pool went from 11 to 24 lines and each class from 8 to 16, the line of a rising level of each race from 8 to 16 (and the common one of the voice "Of My People" too), and the quest and the fall of each of the ten races from 8 to 16, in the three languages; in that voice a quest is told with the lines of the race about a third of the time instead of half. The commonest line of a quest came back 58 times in the climb and now 24, the same line of a level every 8 levels and now every 14, a boss line every 22 bosses and now every 34
- **Class lines for a quest** from four to twelve for each of the nine classes, in the three languages; and a check that fails when a long climb (700 quests, 100 falls, 60 levels, 150 bosses, in three languages) lets one line take more than its share of the pages of its kind
- **The voice "Of My People", rising levels:** a level is told from the lines of the race and the plain ones of the voice together (32 lines instead of 16), so in a climb of sixty levels the same line comes back every 18 to 21 levels instead of every 13; the lines of the race keep their place, so pages already written read the same
- **Boss and hearth lines for each race** (eight in each of the three languages for the ten races, in the voice of each people), the milestones of the voice "Of My People" from eight lines to sixteen, and the hearth page now takes the lines of a race too
- **French, the article of the places:** a land, a fall, a rising, the hearth and a dungeon say "à la Forêt d'Elwynn", "au Mont Hyjal", "aux Tarides", "à l'Île", "du", "des", "d'Elwynn" instead of "à Forêt d'Elwynn"; a name that no noun of a place tells is left as it was

## 0.43.1-beta

- **Pets tab:** with no companion yet the left page keeps its title and a small paw, and the right page says in one line that companions will appear; the one at your side is outlined in gold in the list; the pictures fit their frames (ears and cheeks are no longer cut); "Diet" is left out when the game does not say it; the model stands further back in the arch
- **Quests in the language of now:** a quest page and its tooltip show the title in the language the game speaks today, also for pages written before the change (what the client cannot name stays as it was written)
- **Cover:** "Gold earned" and "Most slain" are left out, and the lines below move up, when the game gives no such statistic (the Burning Crusade client has none), instead of a row that always says "none"

## 0.43.0-beta

- **All the art repainted:** the icons of the pages, the medals, the seals, the pieces of the book, the minimap icon and the tabs have a new painted look, in one style (gold, leather and parchment)
- **Four papers for the pages** (clean, travel, battle, old book), chosen in Settings (Notices page); the corners that turn the page follow the paper
- Three tabs have new names: "Days" is **Journeys** (Jornadas, Étapes), "Map" is **Atlas** and "Goals" is **Deeds** (Feitos, Exploits); Search now sits right under Contents
- The names on the tabs are a size larger and have a dark edge, so they read on the wood; the open wooden tab keeps its buckle tied to the book
- The notice of the Bard with the book shut has four new frames (leather, scroll, carved wood, medallion) and a lyre; the lyre, the name and the three buttons stand on one line in each, the name shrinks to fit its place and the medallion is shown smaller
- The bars of the goals have round ends, and the fill is cut from its picture instead of being squashed
- The cover shows the Tauren from further away and every character without its weapons, so that nothing sticks out of the arch
- The doodles at the foot of a day stand in one strip on a line, all of one size, with the count (x3) when a day held more than one of a kind
- Fixed: the moon of the end of a day and the sun of the date were cut short by the new art

## 0.42.1-beta

- The Bard notice no longer has the plain "plate" look: four looks are left (leather bar, scroll, carved wood, medallion)
- When the music of the game is off (Ctrl+M), the Bard says so on its page and in the chat, instead of staying silent

## 0.42.0-beta

- A quest page can carry one more sentence about the moment, told only when it is true: the first quest of the day, the tenth, twentieth..., a quest far above or far below your level (with the gap in levels), a fat purse (with the gold), a fall just before, or a long absence. Each is drawn from its own phrases, never repeats within the last three quests, and never repeats a phrase within the last five of its kind
- Six more lines in each pool for rare and epic quests and for the notable delivery, gather, explore and seek quests
- The everyday quest pages (delivery, gather, explore, seek, and the general and fight ones) have about twice as many lines: 30 each, 44 for fights
- **Search tab** (between Days and Goals): type a word of a quest, a place, a giver, a companion or a note and the pages found are listed, newest first, with the words found painted and the picture of each page. Choose the kind of page (quests, battles, loot, company, journeys, deeds, notes), how far back (7 days, 30 days, a year) and favourites only; a click opens the page in the book. Capitals and accents do not matter
- **Backup and restore:** `/skald backup` writes the whole diary as text in parts, and `/skald restore` takes the parts back, in any order, only on the character they came from. Everything is checked before anything is touched, the text is never run as code, and the diary replaced is kept whole so `/skald restore undo` brings it back
- Favourites and notes are never dropped when the book passes its 3000 pages (it keeps growing and says so once, with a hint to export), and the counters behind the goals (chains, hard bosses, pet levels, reunions, guild, days written) no longer shrink when old pages go
- The column of tabs closes its step a little when there are many, so it stays above the foot of the cover
- The Skald.toc already lists 16001 and 20506: it loads in the 1.60.1 client and in the Anniversary one
- The column of tabs is shorter: Style, Notices and Options are now three pages of one "Settings" tab, turned with the corners of the book.
- New "Bard" tab: a jukebox of 33 pieces of the game's own music, with play/stop, previous/next, the time played and the volume of the game's music.
- New art for the tabs of the book (leather banners, the open one outlined in gold).
- Five looks for the tabs of the book (leather, ribbon, brass, parchment, carved wood), chosen in the Style tab.
- While a song of the Bard plays and the book is shut, a notice on the screen shows it, with skip and Stop buttons and a note that beats (click it to open the Bard, drag it to move it, right click to hide it); it has five looks, chosen on the Bard tab.
- The Bard goes on by itself when a song ends (by chance with "Shuffle"), has 33 songs on pages, and a Shuffle check.

## 0.41.0-beta

- Pages of a day are filled to about nine tenths, and the last page of the day keeps room for the doodles at the foot: each one a different size, a little crooked and on its own height, scattered by a hand. `/skald density compact|comfy|airy` sets how much is left free (comfy by default; compact is the old way)
- The doodles at the foot of a day grow with the density of the pages: smaller on compact pages, bigger on airy ones
- The letter of the entries on the pages of a day grows with the density: one point more on comfy pages, two on airy ones
- The Style tab has the density of the pages (compact, comfortable, airy) in a row under the size of the text
- 19 new long-haul goals: 800, 1500 and 3000 quests; 10 000 and 25 000 creatures; 50 and 100 bosses; 15 and 30 dungeons; 25 and 35 lands; 30 flight paths; 5000 gold; 50 companion pets; 20 mounts; and pages written on 7, 30, 100 and 365 different days. Diaries that are already past them mark them quietly, with no page
- Three new titles above Legend of the Road (1100, 1600 and 2200 points)
- The goals of a long category (War, for one) go over more pages: the corners of the book or the mouse wheel, with "1 of 2" under the last goal
- The three new titles have their own emblems (a lyre, an open book with a candle, and winged laurels)
- The Skald.toc lists the Anniversary interface (20506) next to 16001, so the addon loads there without "load out of date addons"

## 0.40.0-beta

- **The wax seal of your faction** closes the book: red for the Horde, blue for the Alliance, brown for neutral. The Style tab has a new option, "Seal of the book", to choose it by hand (art by the user).
- **Weather doodles:** a hand-drawn sun, partly cloudy, cloudy, rain, storm, snow, fog or sandstorm, by the climate a land is known for. It is the land's typical weather, not the weather the game shows at the moment (the game does not tell it).
- **Doodles at the foot of each day:** in the free space above the quill the character draws up to three small pictures of what the day held (scroll, star, skull, sword, map, boots, paw, anvil, campfire, mug), a little crooked, as a hand would (art by the user). The note you write carries the small scroll.
- **The day in numbers:** every day now closes with its page of numbers, not only the last one, and the page says which day it is of.

## 0.39.0-beta

- **The book, redrawn:** brass plates for every button (wine-red when chosen) in a frame round each row, a leather strap for "move the notices", and brass rivets, dark when off and lit amber when on, in place of the wax check boxes (art by the user). The pages of the settings tabs are numbered in Roman figures between sprigs of laurel, and the cover title box is a darker scrap of parchment.
- **The wax seal** closes the book, and folded page corners turn the pages (left goes back, right goes on).
- **Cover:** the running head only on the left page (name, diary, Skald), shadows under the feet and in the arch, a ribbon under the medals, the creature most slain with its kind in small italics, handwritten footnotes.
- **Contents:** when the index ends on the left page, the right page shows a card of the zone you stand in: the map drawn from the game's own tiles with the regions already found, the quests of the zone done and total (from QuestDB when installed), and the creatures slain there (counted from the game's kill statistic from now on).
- **Days:** the right page of the last day sums up the day (level, quests, lands, falls, goals, pages); a faint timeline joins the icons; the favourite star shows better and glows on hover.
- **Goals:** a medal with a ribbon for each seal, brass progress bars, an ink stroke under the chosen category, pending goals faded.
- **The Saga:** drop caps in Cinzel Decorative (SIL OFL licence, shipped in `Fonts`), place names, numbers and titles in old gold, an ornamental divider, and ink sketches (the camp of your faction, the road, the scroll, the seals) in a column beside the text.
- **Map tab:** the facts of the region in a framed card, the pages shown in two columns, a soft glow under a row on hover. **Style tab:** the example sentence takes the colour of the chosen ink.
- **`/skald report`** lists what the client can tell for the zone card (map art, explored tiles, QuestDB quests, the zones under each continent).

## 0.38.0-beta

- **The Saga:** a new tab that tells the whole diary as a short book in the first person (prologue, the road, quests, bosses, falls, company, seals and renown, epilogue), in English, Portuguese and French. It is built from the diary and from the game's own statistics, the same diary always gives the same Saga, and the prologue says where your race is born. The letter is larger and the pages are numbered.
- **Skald Reader:** the Saga travels in the exported text and opens after the index, with its own line in it (the names of other players are hidden like on the pages).
- **Goals:** the Goals tab has a new Collection group (mounts and companion pets, read from the game's journals; a goal appears only when this client has that system). Quests and the other counts now use the game's own statistics where it gives them, and what you already owned is marked quietly, without a wave of pages. The points are laid out in one tidy column, and an unrevealed secret goal shows a question mark instead of its value.
- **Memories of the journey:** a quiet notice a week, a month, a hundred days and a year after the first page.
- **Goal points:** the Goals tab grows from 12 to 46 goals in eight groups, each worth points by the rarity of its seal, with a title for the total in the form of your character; the cover has a line with the total.
- **Group:** inviting someone who declines no longer counts as joining a group (no page, no goal).
- **Companions in a realmless world:** players are told apart by name and surname, so two players with the same first name are two companions; the pages tell only the first name, and exports hide both.
- **Variety:** the quest pages of rarity 3 to 5 have eight sentences or more in all three languages.
- **Notices:** a choice of how long a notice stays (4, 6, 10, 15 seconds or until clicked).
- **Bug reports:** `/skald report` opens a block of text to copy with the version, language, page counts, the events this client fired and the ones never seen, the collection systems it has and the last errors caught (no character name, no page text). `/skald probe comms` tests whether addons can talk to each other (nothing is sent unless typed).
- **Pets:** the family of a pet saved in another language is shown in the language of the client.

## 0.37.1-beta

- **Pets:** a new design for the pets page: an icon of the family for each companion (17 families, drawn for the book), the one at your side in the header with its family and level, the model of the pet beside the facts, and the list of companions with the family icon on each line, the current one in a darker name.
- **Reader:** a page of a quest or an item shows a tooltip when the mouse is over it (name, level, rarity, what it was about, who gave it, the place), and a click looks it up in the Wowhead Forever database. The cover shows the race and class.
- **Reader, turning pages:** a curled corner on each page, a click on a page turns it (left back, right forward), the arrows of the bar are now a page icon, and a soft paper sound plays when a page turns (a speaker button switches it off; it is made in the browser, no file).
- **Export window:** redrawn on one grid, wider and with more air, with the banner art in every format and the title in the middle of it, an icon on each button (formats, pages, parts, names), and in the Reader format a line that says how many pages are ready and in how many parts, with the text itself small below it. The button that hides or shows the names of other players had no label and now has one.
- **Names in exports:** names of players with their realm (Name-Realm) are hidden too, and so is the note of a favourite page in the Reader text.
- **Erasing and restoring the diary:** clearing the diary now also clears what it knew about the character (pets, companions, flight paths, goals, standings, boss tries), a diary set aside takes these with it and gives them back when restored, and the book measures its pages again after a restore, an erase or a note added at the limit of pages, so it no longer shows stale pages. An old archive restored in another language no longer writes a zone twice.
- **Empty diary:** the index says "No pages written yet" instead of showing a blank page.
- **Combat:** the diary writes a page when the event happens, in combat as well (the README said otherwise).

## 0.37.0-beta

- **Skald Reader:** your diary read as a book outside the game, on a web page that runs in your browser and sends nothing anywhere. In the game type /skald reader, copy the text and paste it on the page (odemarpizzol.github.io/Skald/reader). It shows the cover, the index and the days with the same icons, and can be saved as a PDF.
- **Names in exports:** what is exported for Discord, as plain text or for the Reader hides the names of other players unless you ask to show them (a button in the export window).
- **Bosses:** where the game announces the encounter, the falls counted for a boss are the ones at that very boss.
- **French:** the lines that say what a goal was about no longer carry a stray character.
- **Faster and lighter:** hiding the names of other players in an export now takes one pass over the words (a diary of 3000 pages with 200 companions went from about 7 seconds to under half a second in the test), the text of a quest is kept on the page only from the uncommon rarity up and cut to what the tooltip shows, and the web Reader opens a diary of 3000 pages in about a tenth of a second.
- **More variety in the humble voice, and in the lines of each class and race:** six new sentences for each kind of page in the humble voice, and every class and every race now has eight lines (they had two or three) for levels, falls and bosses, in English, Portuguese and French; a pool that is still short is drawn in proportion to its size, so the same few lines do not come back one after the other.
- **Any screen:** the book now fits the screen it is on: on a small window, a 4:3 screen or a large interface scale it is drawn smaller instead of going off the edge, and it follows when you change the resolution or the interface scale. In Style there is a new choice for the size of the book (Auto, 80%, 100%, 125%, 150%), also `/skald size auto|80|100|125|150`; it never takes more than the screen holds.
- **Art for the Reader window:** the export window has a header, a button icon, a pasting picture and a ready seal when the Reader format is chosen.
- **Rarity of bosses:** the seal of a boss notice now follows the kill: a dungeon boss is rare, a raid or a heroic run lifts it, so does a fight that took two or more falls, and a boss met away from any dungeon is uncommon. Pages written before keep their epic seal.
- **Settings in order:** the settings are in three tabs (Style: voice, text, ink, cover and book size; Notices: which ones, the sound and where they appear; Options: what the quill records, the diary and its data, with the archived diaries, export and erase together), set apart below the tabs of the diary itself, with ornamental lines between groups. The size of the book was labelled "text size" by mistake and is fixed.
- **Notices:** the title no longer sits against the edge, the sample notice comes in front of the book so it can be dragged, the book returns to the middle if a change of size leaves it off the screen, and the open tab is lit in red with a gold line.
- **Minimap:** the button is always there once the addon is installed; if the library did not draw it, the addon's own button takes its place.

## 0.36.1-beta

- **More variety in the humorous voice:** six new sentences for each kind of page (quests, levels, falls, lands, bosses, dungeons) in English, Portuguese and French, so the jokes come back less often.
- **The cover as a spirit:** while your character is a ghost, a picture stands in the arch instead of the white model of the spirit: a gravestone in the humorous voice, a smiling wisp in the humble one, a candle in the epic one.
- **Tidier notices:** the timer line now runs under the text and the seal stands level with it; the reminder "Where was I?" always stays inside the screen, even where the notices were dragged to.

## 0.36.0-beta

- **Goals:** a new tab with 12 goals that only the diary can tell, in four groups: The Road (flight paths), Stories (quest chains finished, a boss beaten after falling to it), Beasts (companions tamed, one that reaches your level; for hunters) and Company (companions of the road remembered, meeting one again). Click a group on the left page to see its goals on the right, each with a progress bar. A goal reached says what it was about (the quest chain, the boss, the companion) and opens its page in the book. The diary checks them by itself from what it already knows, so what you did before counts too; the ones already reached are marked quietly, and every goal reached from now on is written as a page of its own with the parchment notice. Names and texts in English, Portuguese and French. Some stay hidden ("???") until they are done. Levels, dungeons, bosses and trade skills are left to the game's own achievements.
- **The cover as a spirit:** while your character is a ghost, the cover shows the portrait instead of the model of the spirit (a blown-out white wisp).

## 0.35.1-beta

- **Map markers under the game's:** the diary's markers now sit below the game's own (quests, flight masters, your arrow), so a quest marker under one of ours can be clicked.

## 0.35.0-beta

- **Words that agree with you:** the diary speaks in the first person, and in Portuguese and French the few phrases that carry an agreement ("I fell", "I am glad", "hunter") now follow the sex of your character. The quest descriptions do the same.
- **Crafts, counted better:** the number of items made is read from the format of your client's own message, so it also works with the spacing and the multiplication sign of other languages.
- **Commands in your language:** `/skald forgetpet`, `/skald forgetcompanions` and `/skald tidy` answer in the language of the game.
- Two English sentences about hard-won boss victories read better.
- **Accents and exports:** long texts (quest descriptions, the export for Discord) are no longer cut in the middle of an accented letter, and item names in the export no longer carry the game's internal link codes.
- The "Guild" filter of the map is "Guilda" in Portuguese.
- **The character on the cover:** the model is asked for again a moment after the book opens, so the white patches that showed while the textures of its clothes were still loading go away.
- **More variety:** the hearthstone page has 21 sentences (it had 9), and pages for the hearthstone, resurrection, flight paths, a new home and mounts can also set the scene with the hour of the day ("The afternoon was long and golden").

## 0.34.1-beta

- **Quest descriptions in your language, again:** the description shown over a quest page is the one the game gave you, kept when you accept the quest (or read from the quest log when you hand it in), so it follows the language of your client. Quests accepted before this version have no description to show outside English.

## 0.34.0-beta

- **Victory after the hard road:** when a boss falls after you fell to the dungeon before it, the page says so ("After three falls, the boss is finally down"). The falls are counted for the dungeon you are in, and forgotten two hours after the last one. English, Portuguese and French, with many different sentences.
- **Quests with a story behind them:** the last quest of a chain now tells how long the story took ("Four days ago I agreed to help... today it ends"), from the day the first quest of the chain was accepted.
- **Old company:** when someone who stood beside you in a dungeon or at a boss joins your group again after a day or more, a page tells where you were together ("I took the road again with Thorgar, who stood beside me in The Deadmines"). One page per person every three days at most. The Options tab has a switch to turn it off, and `/skald forgetcompanions` forgets everybody.
- **Crafts, counted:** making the same thing again and again is one page that says how many, not one page for each (pages already written are joined when the game starts).
- **Flight paths:** only the flight master you are standing at is written as learned; paths you already knew before the diary looked are no longer told as new.
- **A memory on the way back:** returning to a land where something dear happened (a favourite page, a hunter's first pet, a boss that cost some falls) shows a quiet notice at the top ("It was here that I tamed my first companion"). If the favourite page has a note of yours, the notice is your own note. At most one every ten minutes and once a week per land; never in combat or in a dungeon. A switch in Options turns it off.

## 0.33.5-beta

- **The hunter's first lessons ("Taming the Beast")** are told as a class milestone: a rare page of their own, in English, Portuguese and French, instead of an ordinary "errand" (the game lends a beast for a little while in each of them). Pages already written get the new rarity and text.
- The family on a pet's page follows the pet's record, which is read again in the language of the client, so it no longer stays in the old language.

## 0.33.4-beta

- **The cover shows your character in 3D also as a spirit** (and a druid in the shape of a bear or a cat shows as the character): the model is asked for the character's native form instead of falling back to the portrait.

## 0.33.3-beta

- The reminder "Where was I?" keeps its text and its quill clear of the gold corners of the parchment.

## 0.33.2-beta

- **Where the notices appear:** at the top of the screen by default; the Style tab has three places (Top, Left, Bottom) next to the button that lets you drag them anywhere. The notice slides in from its edge.

## 0.33.1-beta

- **The notices stand at the left edge** of the screen, in the middle, instead of at the top where the game's banners and talking heads are; they slide in from the left.
- **Move the notices:** in the Style tab, the button "Move the notices" shows a sample for half a minute: drag it where you want the notices to appear (the reminder "Where was I?" uses the same place). Dragging does not open the book.

## 0.33.0-beta

- **New look for the notices:** a parchment with burnt edges and gold corners, a wax seal in the colour of the page's rarity holding its icon, an ornamental rule under the title, and a splash of gold ink as it comes in. The reminder "Where was I?" wears the same parchment.

## 0.32.4-beta

- The notice of a new page moved higher on the screen, above the game's own banners (the "You have reached level N" banner and the like no longer cover it).

## 0.32.3-beta

- **Clicking the reminder** "Where was I?" now opens the book at the newest day (it opened the tab used last, for instance Pets). **Clicking the notice of a new page** opens the book at that page and lights it.

## 0.32.2-beta

- **Map tab, tidier:** the buttons of "When" now say how many pages each choice holds ("All (3)", "This session (0)", "Today (3)"), so an empty choice is no surprise; the controls are spaced so that nothing touches the seals; "This region" shows the name of the land, then its facts (first visit, quests, falls, foes, levels, items, favourites) in the book's own fonts, and a line that says how many of its pages the filters show, or that none matches.

## 0.32.1-beta

- **Your notes on favourite memories look like notes:** written in the handwriting of the book, in the ink of your own notes, indented under the page with a thin gold line at their side, instead of a plain extra line of the page's text.

## 0.32.0-beta

- **From the map to the book:** click a pin on the world map to open its page in the book (the page lights up for a moment).
- **Favourite memories:** a star beside every page of the book marks it as a favourite; right-click it (or Shift-click) to write a note of your own ("Here I got my first rare sword"). The note shows under the page and in the pin's tooltip, and a pin that holds a favourite wears a small star.
- **When:** the Map tab can show all the pages, only those of this session, or only today's, and only the favourite memories.
- **This region:** the Map tab sums up the land you are in: first visit, quests, falls, foes, levels, items and favourites.
- **Faster map:** the markers of a big diary are grouped much faster (a diary of 3000 pages on one map: about fourteen times faster).
- New regression scenarios cover each of these.

## 0.31.16-beta

- **Smaller saved file:** pin positions on the map are kept with four decimals instead of fifteen (old pages are shortened once at login).
- Developer: events are handled by one function each instead of a long chain of comparisons; twelve regression scenarios (language change, renamed or loaned pets, old pages told by id, the old Atlas, the reminder, a failing event...) now run before every release.

## 0.31.15-beta

- **Pets tab:** the facts of the companion no longer touch the arched frame (more room between them); the pet is drawn a little larger.
- **A renamed pet is followed:** renaming the pet in the game updates its name in the Pets tab at once, instead of adding a second companion. (The tab also looks at the pet each time it is opened.)
- `/skald forgetpet <name>` takes a companion out of the list (a loaned pet, a duplicate).

## 0.31.14-beta

- **Pets tab, tidier:** the facts of the companion (family, level, diet, together since) are laid out in two columns, each with a small label over its value, under the name; the arched frame moved below them.

## 0.31.13-beta

- **The pet is drawn larger** in the Pets tab (the mouse wheel still moves the camera).
- **Pets on loan.** A pet lent for a quest (it leaves after a while) is no longer written as a companion: it gets no page and is not listed.
- **Diet:** read from this client's own pet functions (`C_PetInfo`); the Pets tab shows it when the game reports it.
- Developer: `/skald petinfo` now also records what the pet and stable functions answer.

## 0.31.12-beta

- **The notice of a new page is redone:** it names what happened (a new level, a foe defeated, a new companion...), carries the page's own icon, slides in and fades out softly, shows a thin line that shortens with the time left, stays while the mouse is over it, and a click opens the book (a right click only closes it). It tells only the page, not who was there or the hour.
- A pet called by the name of its family no longer gets "Family: Wolf" added to its page.

## 0.31.11-beta

- **Pets tab:** when no pet is out (a loaned pet that left, one that was dismissed or died) the page says "No companion at the moment" and names the last one, instead of still showing it at your side.

## 0.31.10-beta

- The pet in the Pets tab is drawn larger in its frame (the mouse wheel still moves the camera).

## 0.31.9-beta

- **The character on the cover stands still**, facing the reader (drag with the left button to turn it). The pet in the Pets tab is drawn larger inside its frame.

## 0.31.8-beta

- **Pets tab:** the pet now stands in a three-quarter view instead of turning on its own: hold the left button and drag to turn it, and use the mouse wheel to bring the camera closer or further (big animals no longer overflow the frame). On the cover, your character can be turned the same way by dragging; it keeps turning slowly when let go.
- Developer: `/skald petinfo` (with the pet out) records which pet functions this client has, to find where the diet of a pet can be read from.

## 0.31.7-beta

- **Pets tab:** the companion at your side is shown in 3D, turning in an arched frame like your character on the cover (when the pet is not out, the paw takes its place), together with its diet. The total number of companions moved to the right page.

## 0.31.6-beta

- **Faster book:** turning pages in a long diary no longer measures every line again (the layout is kept until something changes): about a hundred times faster in a diary of 3000 pages.
- **Lighter on the game:** spell casts and pet changes are only requested for your own character, so Skald is no longer called for every cast in a raid; money changes are looked at once every few seconds.
- Fix: reputation changes after the first one were not noticed until the next login (a mistake in the check that avoids repeated looks).
- Developer: the code was tidied (constants gathered, dead code removed, about 65 free slots of the 200-local limit of Lua), and the release checks now include a lint and a speed test.

## 0.31.5-beta

- **New icons:** the resurrection page has a winged ankh, the Skinning Knife, the Mining Pick, the blacksmith's hammer and the engineer's spanner have their own drawings, tabards are drawn as a tabard, and the pet's paw matches the new set.

## 0.31.4-beta

- The hunter's tab is called "Pets" (it was cut off in the tab) and its right page has a shorter title, so the list no longer touches the rule.

## 0.31.3-beta

- **Hunters: the companions tab.** A new "Companions" tab in the book shows the pet at your side (name, family, level, since when) and every pet you have had. Pet pages now have their own paw icon and tell the family of the animal.
- Skald's map pins: pets have their own kind of marker and filter.

## 0.31.2-beta

- While your character is a spirit, the cover shows the portrait in a round medallion (the model returns when you are alive again).

## 0.31.1-beta

- **The Hearthstone.** A new page when you use the hearthstone to go home, told with the name of the place where you land. Nothing is written when you use it at the very place it takes you.
- Developer: `/skald probe spells` also records the spells you cast yourself.

## 0.31.0-beta

- **Skald Atlas is now part of Skald.** The pins of your journal on the world map, the "Map" tab (show or hide the markers, smallest rarity, kinds of page, opacity) and the `/skatlas` command are built in: there is nothing else to download. If you had the separate Skald Atlas addon, update it to its last version (it only says that it can be removed) and delete it; until then Skald keeps out of its way and nothing is drawn twice.

## 0.30.5-beta

- **Back from the dead.** A new page when your character returns to life: one voice for the spirit healer, another for the walk back to your own body.

## 0.30.4-beta

- **Icons reviewed.** Claws, spears and "miscellaneous" weapons now use the book's weapon icons instead of the game's square one; food and drink and bandages have drawn icons; the "home bound" page uses the hearthstone.

## 0.30.3-beta

- The Skinning Knife is drawn as a dagger, and the Mining Pick and the blacksmith's hammers as a mace, like the other weapons of the book (they showed the game's own square icon).

## 0.30.2-beta

- **A minimap button of its own.** Skald installed alone now has its round button on the edge of the minimap (click to open the book, drag to move it around the minimap). It no longer needs the Spoken addon for that; with Spoken installed, the button stays in Spoken's menu as before. It can still be hidden in the Style tab or with `/skald minimap`.
- **"Where was I?" redone:** a parchment card with small sections: where the last visit ended, the quests still open, and your note in handwriting. The place is told in the current language of the game. A click opens the book.

## 0.30.1-beta

- **Quest summary on hover:** pass the mouse over a quest page to see a short summary: the title in the colour of its rarity, level and rarity, the objective in plain words, the reward (experience and money), who gave the quest, the place and the date. The objective and the reward come from QuestDB (optional).
- **Pages follow the language of the game.** Quests, items, professions and places are now kept by their id and told in the current language of the client, so changing the language no longer leaves old pages in the old one (and no longer writes a page again for every profession and land already visited). Old pages are brought along at login; `/skald tidy` does it on demand and removes the pages that were repeated by a change of language.
- Pages now remember the id of the item, the map of their place and the creature who gave the quest.
- Fix: the cover shows your portrait instead of a pale wisp while you are a spirit.
- Fix: a death while the zone name is empty no longer leaves a blank in the page.

## 0.30.0-beta

- **Where was I?** On returning after a break of twenty minutes or more, a small parchment recalls where you left off (place and level), the quests still open and an optional note to yourself. Leave the note with `/skald next <text>`; `/skald resume` shows it again in the chat. Can be switched off in the Style tab.
- **Hunters: your companions.** A new page when a pet joins you (the first pet of a new hunter, and each pet after), and another on the day a pet grows to your own level. A hunter who already has a pet when the diary first looks is not told about it.
- Developer: `/skald probe spells` records the spells you learn and the pet events the client reports, to prepare the class milestones of the next versions.

## 0.29.0-beta

- **Français.** The whole diary is now available in French (frFR): every page of the chronicle (quests, items, bosses, levels, deaths, classes, races, narrator's voices), the book, the options, the export and the curated stories of legendary quests. Skald Atlas is translated too. The French was written with Claude and has not yet been read by a native speaker: corrections are welcome.

## 0.28.2-beta

- Fix: the layout audit (`/skald qa`) no longer reports text that simply wraps onto several lines as "cut off".

## 0.28.1-beta

- Developer: `/skald qa` audits the layout of every page and tab (text cut off, running into the foot of a page, across the gutter, drawn over other text, a font that did not load) and keeps the report in the saved variables.

## 0.28.0-beta

- **A notice when a page is written** while the book is closed (level, boss, dungeon, rare item or quest, achievement, mount, milestone...): a small parchment with the quill and a page-turn sound; the minimap button glows for a few seconds. A click opens the book. Can be switched off in the Style tab.
- **Milestones of the journey:** pages for round numbers of creatures slain (100, 500, 1000...), quests, falls and gold.
- **New pages:** home bound at an inn, reputation reached (Friendly and above), a flight path learned. (These three have not been seen in a real Forever session yet.)
- **Who was there:** dungeons, bosses and falls name the companions in your group; a line of the hour of the day (dawn, morning, afternoon, dusk, night); your pet at your side.
- **Chapters carry the name of the place** where most of their days were spent.
- **Style tab:** the narrator's voice (epic, humble, playful), the colour of the leather (brown, blue, green, wine, grey, or by faction), your own title on the cover, the notices on or off.

## 0.27.0-beta

- **Pages that know who you are.** The nine classes (warrior, paladin, hunter, rogue, priest, shaman, mage, warlock, druid) have their own lines for quests, levels, deaths and bosses; the eight races (human, dwarf, night elf, gnome, orc, undead, tauren, troll) for new lands, deaths and levels. About four pages in ten are told in your class's or your race's voice.
- **Quests that were hard or easy for your level** have lines of their own.
- **Items by kind:** swords, axes, maces, staves, ranged weapons, daggers and wands, and cloth, leather, mail and plate each add their own lines.
- About 200 new phrases in English and in Portuguese.

## 0.26.3-beta

- **Less repetition:** about 120 new phrases in English and in Portuguese (quests of every kind, items, new lands, levels, deaths, bosses, dungeons, the closing line of the day), and the diary no longer tells one of the last five phrases of a kind again.
- The map row of the cover reads "Flights taken" (was "Flight paths taken"); the flight icon is the gryphon (Alliance) or the wyvern (Horde).

## 0.26.2-beta

- **Icons for every kind of weapon and more:** dagger, greatsword, polearm, fist weapon, bow, crossbow, gun, thrown weapon, wand, fishing pole, relic and ammo; plus helm, shoulders, gloves, legs, boots, belt, bracers, shield, off-hand, axe, mace and staff. Items without a drawn icon keep the game's own.
- **Cover:** two more rows (flight paths taken, camps made) and drawn icons for gold earned, creature type slain most, flight paths and camps.

## 0.26.1-beta

- **The cover now shows the game's own totals** (Statistics): quests, deaths, dungeons entered, bosses, creatures slain; levels follow your level. New rows: gold earned and the creature type you have slain most. Where a number cannot be read the diary's own count is used.
- **Items:** hover an item page to read its tooltip (beside the book, without the comparison); shift-click puts the link in chat. Item names are written in the dark ink of their rarity so they read on parchment; the item's kind decides its icon (helm, gloves, boots, belt, bracers, legs, shoulders, shield, off-hand, axe, mace, staff, sword, armour, ring, amulet, trinket, cloak, bag); anything else shows the game's own icon. Shields and off-hand items count as gear.
- Fixes: the quality of an item is read from the new client's colour codes; the page header shows your character and the chapter.
- Developer: `/skald stats` lists every statistic of the game into the saved variables; `/skald probe` records quest data.

## 0.26.0-beta — first public beta

- **Items.** Gear you receive (weapons, armour, rings, amulets, trinkets, cloaks, bags) becomes a page with its own icon and a line by kind and by how you got it. Other goods only if rare (blue or better); switch in Options. Smallest rarity and a daily limit keep it tidy.
- **Notes.** The inkwell at the foot of a day opens a ruled line on the page; what you write becomes a dated page of the diary. Old one-line notes are converted.
- **Options redesigned:** what the quill records, smallest rarity for quests and for items (click a seal), text size, ink (sepia, iron gall, burgundy), a new day each real day or each login, closing line each night, page-turn sound.
- **Book:** new rarity seals and icons, a "Today" button when you are away from the newest day, a brass close stud, a header with your character and the chapter, a day with no place shows only its date.
- Page-turn sound; an event that fails is reported once instead of repeating.
- The diary now keeps up to 3000 pages (it was 500).
- Fixes: the saved text size now applies at login; the date line no longer shifts left when turning pages; the note box no longer covers the entries; the corners of the pages no longer show a pale wedge.

## 0.25.0 — first build as Skald

- Renamed from the working title *Chronicler* to **Skald**. Commands are now `/skald` and `/sk`.
- New window: a leather-bound open book with a cover (3D character and the story so far), contents by chapter, one day per page, notes of your own, leather tabs and page-turning corners. Cinzel, EB Garamond and Caveat fonts bundled (OFL).
- Options and Map pages redesigned for the book.
- Saved variables renamed (`SkaldDB`, `SkaldCharDB`); the first run with the new name starts from the files copied from the old addon.

## Before the rename (internal builds, as Chronicler)

- Quest rarity (grey to orange) from the reward, chain and story; curated stories for a few legendary quests; detail levels (few, normal, all).
- Quest type (fight, gather, explore, seek, delivery) chooses the wording of the page.
- Creatures slain read from the game's Statistics panel, with an estimate as fallback.
- One diary per character (tracked by character GUID), archive of old diaries with restore.
- Day summary pages, export for Discord and plain text, profession and event icons.
- Map companion (now Skald Atlas): pins on the world map by rarity, with filters.
