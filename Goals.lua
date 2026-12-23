-- Skald: the goals tab. Goals the diary checks by itself, from what it already knows (pages, counters, pets,
-- companions, trades, flight paths, lands). A goal reached is written as a page of its own; the ones already
-- reached when the diary first looks are marked quietly, without a page.
--
-- Loaded after Skald.lua: it uses SkaldAPI (AddTab, AddEntry, entryHook...) and the saved diary SkaldCharDB.
local _, ns = ...
local L = ns.LOCALES[ns.LocaleKey()] or ns.LOCALES.enUS

-- Texts of the tab and of every goal (the page of a goal reached has its own phrases in Locales.lua).
local UI_TEXT = {
    deDE = {
        TAB = "Taten",
        OF = "%d von %d",
        DONE_ON = "Erreicht am %s",
        BEFORE = "Erreicht, bevor das Tagebuch mitzählte",
        SECRET = "???",
        SECRET_HINT = "Ein Ziel, das noch entdeckt werden will.",
        DATE = "%d.%m.%Y",
        TOTAL = "%d von %d Zielen erreicht",
        POINTS = "%d von %d Punkten",
        PTS = "%d Pkt.",
        WORTH = "%d Punkte wert",
        NEXT_TITLE = "Nächster Titel: %s, bei %d Punkten.",
        TITLES = {
            [0] = "Neu angekommen",
            [50] = "Auf Wanderschaft",
            [150] = "Weit gereist",
            [300] = "Wegweisend",
            [500] = "In Geschichten bewahrt",
            [750] = "Legende des Weges",
            [1100] = "Ein Name in den Liedern",
            [1600] = "Stimme der langen Geschichten",
            [2200] = "Unsterblich in Azeroth",
        },
        EMPTY = "Hier steht noch nichts.",
        EVID = {
            chain = "„%s“, eine Reihe aus %d Quests.",
            hard = "%s (Stürze zuvor: %d).",
            reunion = "Wiedergetroffen: %s.",
            pet = "%s (%s).",
            petlevel = "%s erreichte meine Stufe.",
            with = "Mit: %s.",
        },
        OPEN_HINT = "Klicken, um die Seite im Buch zu öffnen.",
        CATS = {
            explorer = "Erkundung",
            road = "Der Weg",
            story = "Geschichten",
            war = "Krieg",
            craft = "Handwerk",
            beasts = "Tiere",
            company = "Gesellschaft",
            collection = "Sammlung",
            renown = "Wohlstand und Ansehen",
        },
        FACT = {
            days = "Schreibe an %d verschiedenen Tagen Seiten.",
            zones = "Entdecke %d Gebiete.",
            flights = "Lerne %d Flugrouten kennen.",
            level = "Erreiche Stufe %d.",
            quests = "Schließe %d Quests ab.",
            chains = "Abgeschlossene Questreihen: %d.",
            rareQ = "Schließe eine seltene oder höherwertige Quest ab.",
            epicQ = "Schließe eine epische oder höherwertige Quest ab.",
            dungeons = "Besuchte Dungeons: %d.",
            bosses = "Bezwungene Bosse: %d.",
            hardBoss = "Bezwinge einen Boss, nachdem du ihm zuvor unterlegen bist.",
            kills = "Besiegte Kreaturen: %d.",
            profs = "Erlernte Berufe: %d.",
            skillStep = "Erreiche in einem Beruf eine Fertigkeit von %d.",
            pets = "Gezähmte Gefährten: %d.",
            petLevel = "Erlebe, wie ein Gefährte deine Stufe erreicht.",
            companions = "Bekannte Weggefährten: %d.",
            reunions = "Triff jemanden aus einem Dungeon wieder.",
            guild = "Tritt einer Gilde bei.",
            party = "Tritt erstmals einer Gruppe bei.",
            mounts = "Gesammelte Reittiere: %d.",
            critters = "Gesammelte Haustiere: %d.",
            gold = "Besitze %d Gold.",
            repFriendly = "Erreiche bei einer Fraktion den Rufstatus „Freundlich“.",
            repHonored = "Erreiche bei einer Fraktion den Rufstatus „Wohlwollend“.",
            repExalted = "Erreiche bei einer Fraktion den Rufstatus „Ehrfürchtig“.",
            bgWins = "Gewonnene Schlachtfelder: %d.",
            chronShared = "Mit der Gilde geteilte Expeditionen: %d.", chronChapters = "Kapitel in der Chronik der Gilde: %d.",
            chronVoices = "Ein Kapitel, von %d Mitgliedern der Gilde erzählt.", chronNotes = "Geteilte Expeditionen mit einer geschriebenen Erinnerung: %d.",
        },
        NAMES_AT70 = {
            level60 = "Sechzig, und der Weg geht weiter",
        },
        NAMES = {
            quests800 = "An achthundert Türen geklopft",
            quests1500 = "Ein Leben voller Aufträge",
            quests3000 = "Die längste Geschichte im Gasthaus",
            kills10000 = "Eine Ernte von zehntausend",
            kills25000 = "Das Buch des Schnitters",
            bosses50 = "Fünfzig Throne gestürzt",
            bosses100 = "Hundert Kronen im Staub",
            dungeons15 = "Im Dunkeln zu Hause",
            dungeons30 = "Jeder Keller, jede Gruft",
            zones25 = "Die halbe Welt unter den Füßen",
            zones35 = "Kein Winkel bleibt leer",
            flights30 = "Die Greifenmeister kennen mich",
            gold5000 = "Ein königliches Lösegeld",
            critters50 = "Eine Menagerie in meinen Taschen",
            mounts20 = "Ein Stall für einen Kriegsherrn",
            days7 = "Eine Woche voller Seiten",
            days30 = "Ein Monat bei Kerzenlicht",
            days100 = "Hundert Tage in Tinte",
            days365 = "Ein Jahr im Buch",
            zones3 = "Erste Horizonte",
            zones8 = "Stiefel auf vielen Wegen",
            zones15 = "Die Karte trägt meinen Namen",
            flights5 = "Ein Platz über den Wolken",
            flights15 = "Himmelswege von Azeroth",
            level10 = "Über die erste Schwelle",
            level20 = "Ein Name in den Gasthäusern",
            level30 = "Der Weg steckt in den Knochen",
            level40 = "Zeit für ein Reittier",
            level50 = "Der lange Aufstieg",
            level60 = "Auf dem Dach der Welt",
            quests50 = "Aufträge und Eide",
            quests150 = "Hundert kleine Versprechen",
            quests400 = "Das Questlog ist ein Buch",
            chains1 = "Eine Geschichte bis zum Ende",
            chains5 = "Fünf lange Wege",
            rareQ = "Ein Siegel wert",
            epicQ = "Eine Geschichte für Barden",
            dungeons1 = "In die Tiefe",
            dungeons5 = "Immer tiefer",
            bosses1 = "Der erste bezwungene Gegner",
            bosses10 = "Zehn Throne gestürzt",
            hardBoss = "Sieg nach schwerem Weg",
            kills500 = "Ein Feld gefallener Gegner",
            kills2500 = "Die Wildnis erinnert sich",
            profs1 = "Lernende Hände",
            profs2 = "Zwei Berufe, ein Paar Hände",
            skill1 = "Das Zeichen der Lehrzeit",
            skill2 = "Der Stolz der Gesellenzeit",
            skill3 = "Erfahrene Hände",
            skill4 = "Meisterschaft im Handwerk",
            pets1 = "Ein Freund aus der Wildnis",
            pets5 = "Ein Rudel unterwegs",
            pets10 = "Das ganze Bestiarium",
            petLevel = "Seite an Seite, Stufe um Stufe",
            companions1 = "Gesellschaft auf dem Weg",
            companions5 = "Ein Kreis von Freunden",
            reunions = "Alte Weggefährten, neu vereint",
            guild = "Unter einem Banner",
            party = "Gemeinsam stark",
            mounts1 = "Der erste Steigbügel",
            mounts5 = "Ein eigener Stall",
            mounts10 = "Hufe, Flügel und Schuppen",
            critters1 = "Ein kleiner Gefährte",
            critters10 = "Taschen voller Freunde",
            critters25 = "Eine kleine Arche",
            gold10 = "Ein paar gute Münzen",
            gold100 = "Ein schwerer Geldbeutel",
            gold1000 = "Ein Drachenhort",
            repFriendly = "Ein freundliches Gesicht",
            repHonored = "Ein geehrter Gast",
            repExalted = "Unter den Ehrfürchtigen",
            bg1 = "Erstes Blut auf dem Feld",
            bg10 = "Altgedient unter Bannern",
            bg50 = "Das Buch des Kriegsherrn",
            level70 = "Zwei Welten unter meinen Stiefeln",
            chron1 = "Eine Geschichte für die Halle", chron5 = "{g:Hüter|Hüterin} der Gildengeschichten", chron15 = "{g:Chronist|Chronistin} der Gilde",
            chapters5 = "Ein Regal geteilter Tage", chapters20 = "Das große Buch der Halle", voices3 = "Viele Stimmen, eine Geschichte", notes5 = "Tinte für die Erinnerung",
        },
    },
    enUS = {
        TAB = "Deeds", OF = "%d of %d", DONE_ON = "Done on %s", BEFORE = "Done before the diary counted", SECRET = "???",
        SECRET_HINT = "A goal still to be found.", DATE = "%m/%d/%Y", TOTAL = "%d of %d goals reached",
        POINTS = "%d of %d points", PTS = "%d pts", WORTH = "Worth %d points", NEXT_TITLE = "Next title: %s, at %d points.",
        TITLES = { [0] = "Newcomer", [50] = "Wanderer", [150] = "Wayfarer", [300] = "Trailblazer", [500] = "Storied One", [750] = "Legend of the Road", [1100] = "A Name in the Songs", [1600] = "Keeper of Long Tales", [2200] = "Immortal of Azeroth" },
        EMPTY = "Nothing here yet.",
        EVID = { chain = "\"%s\", a chain of %d quests.", hard = "%s (falls before it: %d).", reunion = "Met again: %s.", pet = "%s (%s).", petlevel = "%s reached my level.", with = "With: %s." },
        OPEN_HINT = "Click to open the page in the book.",
        CATS = { explorer = "Exploration", road = "The Road", story = "Stories", war = "War", craft = "Crafts", beasts = "Beasts", company = "Company", collection = "Collection", renown = "Fortune & Renown" },
        FACT = {
            days = "Write pages on %d different days.",
            zones = "Discover %d lands.", flights = "Learn %d flight paths.", level = "Reach level %d.",
            quests = "Complete %d quests.", chains = "Quest chains finished: %d.", rareQ = "Complete a rare quest or better.",
            epicQ = "Complete an epic quest or better.", dungeons = "Dungeons visited: %d.", bosses = "Bosses defeated: %d.",
            hardBoss = "Defeat a boss after falling to it.", kills = "Creatures defeated: %d.", profs = "Trades learned: %d.",
            skillStep = "Reach %d skill in a trade.", pets = "Companions tamed: %d.", petLevel = "See a companion reach your level.",
            companions = "Companions of the road remembered: %d.", reunions = "Meet again someone from a dungeon.",
            guild = "Join a guild.", party = "Join a group for the first time.",
            mounts = "Mounts collected: %d.", critters = "Companion pets collected: %d.",
            gold = "Hold %d gold.", repFriendly = "Become Friendly with a faction.", repHonored = "Become Honored with a faction.", repExalted = "Reach Exalted with a faction.", bgWins = "Battlegrounds won: %d.",
            chronShared = "Expeditions shared with the guild: %d.", chronChapters = "Chapters in the guild's chronicle: %d.",
            chronVoices = "A chapter told by %d members of the guild.", chronNotes = "Shared expeditions with a memory written: %d.",
        },
        NAMES_AT70 = { level60 = "Sixty, and the Road Goes On" },
        NAMES = {
            quests800 = "Eight Hundred Doors Knocked", quests1500 = "A Life Written in Errands", quests3000 = "The Tavern's Longest Tale",
            kills10000 = "A Harvest of Ten Thousand", kills25000 = "The Reaper's Ledger", bosses50 = "Fifty Thrones Toppled", bosses100 = "A Hundred Crowns in the Dust",
            dungeons15 = "At Home in the Dark", dungeons30 = "Every Cellar, Every Crypt", zones25 = "Half the World Underfoot", zones35 = "No Corner Left Blank",
            flights30 = "The Gryphon Masters Know Me", gold5000 = "A King's Ransom", critters50 = "A Menagerie in My Pockets", mounts20 = "A Stable Fit for a Warlord",
            days7 = "A Week of Pages", days30 = "A Month by Candlelight", days100 = "A Hundred Days Inked", days365 = "A Year in the Book",
            zones3 = "First Horizons", zones8 = "Boots on Many Roads", zones15 = "The Map Has My Name",
            flights5 = "A Seat Above the Clouds", flights15 = "Sky Roads of Azeroth",
            level10 = "Past the First Threshold", level20 = "A Name in the Taverns", level30 = "The Road in the Bones",
            level40 = "Time for a Mount", level50 = "The Long Climb", level60 = "At the Top of the World",
            quests50 = "Errands and Oaths", quests150 = "A Hundred Small Promises", quests400 = "The Quest Log Is a Book",
            chains1 = "A Story Told to the End", chains5 = "Five Long Roads", rareQ = "Worth a Seal", epicQ = "A Tale for the Bards",
            dungeons1 = "Into the Depths", dungeons5 = "Ever Deeper", bosses1 = "The First Fall of a Foe", bosses10 = "Ten Thrones Toppled",
            hardBoss = "Victory After the Hard Road", kills500 = "A Field of Fallen Foes", kills2500 = "The Wild Remembers",
            profs1 = "Hands Learning", profs2 = "Two Trades, One Pair of Hands", skill1 = "The Apprentice's Mark",
            skill2 = "The Journeyman's Pride", skill3 = "Expert Hands", skill4 = "Master of the Trade",
            pets1 = "A Friend from the Wild", pets5 = "A Pack on the Road", pets10 = "The Whole Bestiary",
            petLevel = "Side by Side, Level for Level", companions1 = "The Road Has Company", companions5 = "A Circle of Friends",
            reunions = "Old Company, Met Again", guild = "Under One Banner", party = "Strength in Numbers",
            mounts1 = "The First Stirrup", mounts5 = "A Stable of My Own", mounts10 = "Hooves, Wings and Scales",
            critters1 = "A Small Companion", critters10 = "Pockets Full of Friends", critters25 = "A Little Ark of Critters",
            gold10 = "A Few Good Coins", gold100 = "A Heavy Purse", gold1000 = "A Dragon's Hoard",
            repFriendly = "A Friendly Face", repHonored = "Honored Guest", repExalted = "Among the Exalted", bg1 = "First Blood on the Field", bg10 = "A Veteran of the Banners", bg50 = "The Warlord's Ledger", level70 = "Two Worlds Under My Boots",
            chron1 = "A Tale for the Hall", chron5 = "Keeper of the Guild's Tales", chron15 = "The Guild's Chronicler",
            chapters5 = "A Shelf of Shared Days", chapters20 = "The Hall's Great Book", voices3 = "Many Voices, One Tale", notes5 = "Ink for the Memory",
        },
    }, esES = {
            TAB = "Hazañas",
            OF = "%d de %d",
            DONE_ON = "Lograda el %s",
            BEFORE = "Lograda antes de que el diario llevara la cuenta",
            SECRET = "???",
            SECRET_HINT = "Una meta que aún debes descubrir.",
            DATE = "%d/%m/%Y",
            TOTAL = "%d de %d metas alcanzadas",
            POINTS = "%d de %d puntos",
            PTS = "%d pts",
            WORTH = "Vale %d puntos",
            NEXT_TITLE = "Próximo título: %s, con %d puntos.",
            TITLES = {
                [0] = "Recién llegad{g:o|a}",
                [50] = "Caminante",
                [150] = "Viajante",
                [300] = "Abrecaminos",
                [500] = "Un nombre con historia",
                [750] = "Leyenda del camino",
                [1100] = "Un nombre en las canciones",
                [1600] = "Guardi{g:án|ana} de largos relatos",
                [2200] = "Inmortal de Azeroth",
            },
            EMPTY = "Todavía no hay nada aquí.",
            EVID = {
                chain = "«%s», una cadena de %d misiones.",
                hard = "%s (caídas anteriores: %d).",
                reunion = "Reencuentro con %s.",
                pet = "%s (%s).",
                petlevel = "%s alcanzó mi nivel.",
                with = "Con: %s.",
            },
            OPEN_HINT = "Haz clic para abrir la página en el libro.",
            CATS = {
                explorer = "Exploración",
                road = "El camino",
                story = "Historias",
                war = "Guerra",
                craft = "Oficios",
                beasts = "Bestias",
                company = "Compañía",
                collection = "Colección",
                renown = "Fortuna y renombre",
            },
            FACT = {
                days = "Escribe páginas en %d días distintos.",
                zones = "Descubre %d tierras.",
                flights = "Aprende %d rutas de vuelo.",
                level = "Alcanza el nivel %d.",
                quests = "Completa %d misiones.",
                chains = "Cadenas de misiones completadas: %d.",
                rareQ = "Completa una misión rara o superior.",
                epicQ = "Completa una misión épica o superior.",
                dungeons = "Mazmorras visitadas: %d.",
                bosses = "Jefes derrotados: %d.",
                hardBoss = "Derrota a un jefe después de caer ante él.",
                kills = "Criaturas vencidas: %d.",
                profs = "Oficios aprendidos: %d.",
                skillStep = "Alcanza %d de habilidad en un oficio.",
                pets = "Compañías domesticadas: %d.",
                petLevel = "Ve a una compañía alcanzar tu nivel.",
                companions = "Compañías de viaje recordadas: %d.",
                reunions = "Reencuéntrate con alguien de una mazmorra.",
                guild = "Únete a una hermandad.",
                party = "Forma parte de un grupo por primera vez.",
                mounts = "Monturas reunidas: %d.",
                critters = "Mascotas de compañía reunidas: %d.",
                gold = "Reúne %d de oro.",
                repFriendly = "Alcanza Amistoso con una facción.",
                repHonored = "Alcanza Honorable con una facción.",
                repExalted = "Alcanza Exaltado con una facción.",
                bgWins = "Campos de batalla ganados: %d.",
                chronShared = "Expediciones compartidas con la hermandad: %d.", chronChapters = "Capítulos en la crónica de la hermandad: %d.",
                chronVoices = "Un capítulo contado por %d miembros de la hermandad.", chronNotes = "Expediciones compartidas con un recuerdo escrito: %d.",
            },
            NAMES_AT70 = {
                level60 = "Sesenta, y el camino continúa",
            },
            NAMES = {
                quests800 = "Ochocientas puertas llamadas",
                quests1500 = "Una vida de encargos",
                quests3000 = "El relato más largo de la taberna",
                kills10000 = "Diez mil encuentros vencidos",
                kills25000 = "El libro de la siega",
                bosses50 = "Cincuenta tronos vacíos",
                bosses100 = "Cien coronas en el polvo",
                dungeons15 = "En casa entre las sombras",
                dungeons30 = "Cada sótano, cada cripta",
                zones25 = "Medio mundo bajo los pies",
                zones35 = "Ni un rincón sin conocer",
                flights30 = "Los maestros de vuelo me conocen",
                gold5000 = "El rescate de un rey",
                critters50 = "Un pequeño mundo en los bolsillos",
                mounts20 = "Un establo digno de un caudillo",
                days7 = "Una semana de páginas",
                days30 = "Un mes a la luz de las velas",
                days100 = "Cien días de tinta",
                days365 = "Un año en el libro",
                zones3 = "Primeros horizontes",
                zones8 = "Botas de muchos caminos",
                zones15 = "El mapa conoce mi nombre",
                flights5 = "Un asiento sobre las nubes",
                flights15 = "Los caminos del cielo",
                level10 = "El primer umbral",
                level20 = "Un nombre en las tabernas",
                level30 = "El camino en los huesos",
                level40 = "Tiempo de monturas",
                level50 = "La larga subida",
                level60 = "En lo alto del mundo",
                quests50 = "Encargos y juramentos",
                quests150 = "Cien pequeñas promesas",
                quests400 = "El registro ya es un libro",
                chains1 = "Una historia hasta el final",
                chains5 = "Cinco caminos largos",
                rareQ = "Una marca merecida",
                epicQ = "Un relato para los bardos",
                dungeons1 = "Hacia las profundidades",
                dungeons5 = "Cada vez más adentro",
                bosses1 = "La primera gran victoria",
                bosses10 = "Diez tronos derribados",
                hardBoss = "Volver para vencer",
                kills500 = "Un campo de encuentros superados",
                kills2500 = "La naturaleza recuerda",
                profs1 = "Manos que aprenden",
                profs2 = "Dos oficios, unas manos",
                skill1 = "La marca del aprendiz",
                skill2 = "Orgullo de oficial",
                skill3 = "Manos expertas",
                skill4 = "Maestría del oficio",
                pets1 = "Amistad de la naturaleza",
                pets5 = "Una manada en el camino",
                pets10 = "Todo un bestiario",
                petLevel = "Creciendo a mi lado",
                companions1 = "El camino tiene compañía",
                companions5 = "Un círculo de amistades",
                reunions = "Volver a compartir el camino",
                guild = "Bajo un mismo estandarte",
                party = "La fuerza del grupo",
                mounts1 = "El primer estribo",
                mounts5 = "Un establo propio",
                mounts10 = "Cascos, alas y escamas",
                critters1 = "Una pequeña compañía",
                critters10 = "Bolsillos llenos de amistades",
                critters25 = "Un arca en miniatura",
                gold10 = "Unas buenas monedas",
                gold100 = "La bolsa pesa",
                gold1000 = "El tesoro de un dragón",
                repFriendly = "Un rostro conocido",
                repHonored = "Una visita de honor",
                repExalted = "Entre quienes dejan huella",
                bg1 = "Mi primera batalla en el campo",
                bg10 = "Veteran{g:o|a} de los estandartes",
                bg50 = "El libro del caudillo",
                level70 = "Dos mundos bajo mis botas",
                chron1 = "Una historia para el salón", chron5 = "{g:Guardián|Guardiana} de las historias", chron15 = "Cronista de la hermandad",
                chapters5 = "Un estante de días compartidos", chapters20 = "El gran libro del salón", voices3 = "Muchas voces, una historia", notes5 = "Tinta para el recuerdo",
            },
        },
    ptBR = {
        TAB = "Feitos", OF = "%d de %d", DONE_ON = "Cumprida em %s", BEFORE = "Cumprida antes do início dos registros", SECRET = "???",
        SECRET_HINT = "Uma meta ainda por descobrir.", DATE = "%d/%m/%Y", TOTAL = "%d de %d metas cumpridas",
        POINTS = "%d de %d pontos", PTS = "%d pts", WORTH = "Vale %d pontos", NEXT_TITLE = "Próximo título: %s, com %d pontos.",
        TITLES = { [0] = "Recém-chegad{g:o|a}", [50] = "Caminhante", [150] = "Viajante", [300] = "Desbravador{g:|a}", [500] = "Personagem de Lendas", [750] = "Lenda da Estrada", [1100] = "Um Nome nas Canções", [1600] = "Guardi{g:ão|ã} das Longas Histórias", [2200] = "Imortal de Azeroth" },
        EMPTY = "Nada aqui ainda.",
        EVID = { chain = "\"%s\", uma cadeia de %d missões.", hard = "%s (quedas antes da vitória: %d).", reunion = "Reencontro com %s.", pet = "%s (%s).", petlevel = "%s alcançou o meu nível.", with = "Com: %s." },
        OPEN_HINT = "Clique para abrir a página no livro.",
        CATS = { explorer = "Exploração", road = "A Estrada", story = "Histórias", war = "Guerra", craft = "Ofícios", beasts = "Feras", company = "Companhia", collection = "Coleção", renown = "Fortuna e Renome" },
        FACT = {
            days = "Escreva páginas em %d dias diferentes.",
            zones = "Descubra %d terras.", flights = "Aprenda %d rotas de voo.", level = "Chegue ao nível %d.",
            quests = "Cumpra %d missões.", chains = "Cadeias de missões concluídas: %d.", rareQ = "Cumpra uma missão rara ou melhor.",
            epicQ = "Cumpra uma missão épica ou melhor.", dungeons = "Masmorras visitadas: %d.", bosses = "Chefes derrotados: %d.",
            hardBoss = "Derrote um chefe depois de sofrer uma derrota nessa luta.", kills = "Criaturas vencidas: %d.", profs = "Ofícios aprendidos: %d.",
            skillStep = "Alcance %d de habilidade num ofício.", pets = "Companheiros domados: %d.", petLevel = "Veja um companheiro alcançar o seu nível.",
            companions = "Companheiros de estrada lembrados: %d.", reunions = "Reencontre alguém de uma masmorra.",
            guild = "Entre numa guilda.", party = "Junte-se a um grupo pela primeira vez.",
            mounts = "Montarias reunidas: %d.", critters = "Mascotes reunidos: %d.",
            gold = "Tenha %d de ouro.", repFriendly = "Alcance o grau Amistoso com uma facção.", repHonored = "Alcance o grau Honrado com uma facção.", repExalted = "Alcance o grau Exaltado com uma facção.", bgWins = "Campos de batalha vencidos: %d.",
            chronShared = "Expedições compartilhadas com a guilda: %d.", chronChapters = "Capítulos na crônica da guilda: %d.",
            chronVoices = "Um capítulo contado por %d membros da guilda.", chronNotes = "Expedições compartilhadas com uma lembrança escrita: %d.",
        },
        NAMES_AT70 = { level60 = "Sessenta, e a Estrada Continua" },
        NAMES = {
            quests800 = "Oitocentas Portas Batidas", quests1500 = "Uma Vida Escrita em Recados", quests3000 = "O Conto Mais Longo da Taverna",
            kills10000 = "Uma Colheita de Dez Mil", kills25000 = "O Livro de Contas do Ceifador", bosses50 = "Cinquenta Tronos Derrubados", bosses100 = "Cem Coroas no Pó",
            dungeons15 = "À Vontade no Escuro", dungeons30 = "Cada Porão, Cada Cripta", zones25 = "Metade do Mundo Sob os Pés", zones35 = "Nenhum Canto em Branco",
            flights30 = "Os Mestres de Voo Me Conhecem", gold5000 = "O Resgate de um Rei", critters50 = "Um Zoológico nos Bolsos", mounts20 = "Um Estábulo Digno de um Senhor da Guerra",
            days7 = "Uma Semana de Páginas", days30 = "Um Mês à Luz de Vela", days100 = "Cem Dias em Tinta", days365 = "Um Ano no Livro",
            zones3 = "Primeiros Horizontes", zones8 = "Botas em Muitas Estradas", zones15 = "O Mapa Tem o Meu Nome",
            flights5 = "Um Assento Acima das Nuvens", flights15 = "Estradas do Céu de Azeroth",
            level10 = "Além do Primeiro Limiar", level20 = "Um Nome nas Tavernas", level30 = "A Estrada nos Ossos",
            level40 = "Hora da Montaria", level50 = "A Longa Subida", level60 = "No Topo do Mundo",
            quests50 = "Recados e Juramentos", quests150 = "Cento e Cinquenta Pequenas Promessas", quests400 = "O Diário de Missões É um Livro",
            chains1 = "Uma História Contada até o Fim", chains5 = "Cinco Longas Estradas", rareQ = "Digna de um Selo", epicQ = "Um Conto para os Bardos",
            dungeons1 = "Rumo às Profundezas", dungeons5 = "Cada Vez Mais Fundo", bosses1 = "A Primeira Queda de um Inimigo", bosses10 = "Dez Tronos Derrubados",
            hardBoss = "Vitória Depois do Caminho Difícil", kills500 = "Um Campo de Inimigos Caídos", kills2500 = "A Natureza Se Lembra",
            profs1 = "Mãos que Aprendem", profs2 = "Dois Ofícios, Um Par de Mãos", skill1 = "A Marca do Aprendiz",
            skill2 = "O Orgulho do Oficial", skill3 = "Mãos de Perito", skill4 = "Mestre do Ofício",
            pets1 = "Um Amigo da Natureza", pets5 = "Uma Matilha na Estrada", pets10 = "Todo o Bestiário",
            petLevel = "Lado a Lado, Nível a Nível", companions1 = "A Estrada Tem Companhia", companions5 = "Um Círculo de Amigos",
            reunions = "Velha Companhia, Reencontrada", guild = "Sob Uma Só Bandeira", party = "A Força do Grupo",
            mounts1 = "O Primeiro Estribo", mounts5 = "Uma Cocheira Só Minha", mounts10 = "Cascos, Asas e Escamas",
            critters1 = "Um Pequeno Companheiro", critters10 = "Bolsos Cheios de Amigos", critters25 = "Uma Arca de Bichinhos",
            gold10 = "Algumas Boas Moedas", gold100 = "Uma Bolsa Pesada", gold1000 = "O Tesouro de um Dragão",
            repFriendly = "Um Rosto Amigo", repHonored = "Hóspede de Honra", repExalted = "Entre os Exaltados", bg1 = "Primeiro Sangue no Campo", bg10 = "Uma Vida de Estandartes", bg50 = "O Livro do Senhor da Guerra", level70 = "Dois Mundos Sob as Minhas Botas",
            chron1 = "Uma História para o Salão", chron5 = "{g:Guardião|Guardiã} das Histórias da Guilda", chron15 = "Cronista da Guilda",
            chapters5 = "Uma Estante de Dias Compartilhados", chapters20 = "O Grande Livro do Salão", voices3 = "Muitas Vozes, Uma História", notes5 = "Tinta para a Memória",
        },
    },
    frFR = {
        TAB = "Exploits", OF = "%d sur %d", DONE_ON = "Accompli le %s", BEFORE = "Accompli avant que le journal compte", SECRET = "???",
        SECRET_HINT = "Un objectif encore à découvrir.", DATE = "%d/%m/%Y", TOTAL = "%d objectifs atteints sur %d",
        POINTS = "%d points sur %d", PTS = "%d pts", WORTH = "Vaut %d points", NEXT_TITLE = "Prochain titre\194\160: %s, à %d points.",
        TITLES = { [0] = "Nouv{g:el|elle} arrivant{g:|e}", [50] = "Voyageu{g:r|se}", [150] = "Routi{g:er|ère}", [300] = "Pionni{g:er|ère}", [500] = "Personnage de légende", [750] = "Légende de la route", [1100] = "Un nom dans les chansons", [1600] = "Gardien{g:|ne} des longs récits", [2200] = "Immortel{g:|le} d'Azeroth" },
        EMPTY = "Rien ici pour l'instant.",
        EVID = { chain = "«\194\160%s\194\160», une chaîne de %d quêtes.", hard = "%s (chutes avant lui\194\160: %d).", reunion = "Retrouvailles avec %s.", pet = "%s (%s).", petlevel = "%s a atteint mon niveau.", with = "Avec\194\160: %s." },
        OPEN_HINT = "Cliquez pour ouvrir la page dans le livre.",
        CATS = { explorer = "Exploration", road = "La Route", story = "Histoires", war = "Guerre", craft = "Métiers", beasts = "Bêtes", company = "Compagnie", collection = "Collection", renown = "Fortune et renom" },
        FACT = {
            days = "Écrivez des pages pendant %d jours différents.",
            zones = "Découvrez %d contrées.", flights = "Apprenez %d routes aériennes.", level = "Atteignez le niveau %d.",
            quests = "Accomplissez %d quêtes.", chains = "Chaînes de quêtes terminées\194\160: %d.", rareQ = "Accomplissez une quête rare ou mieux.",
            epicQ = "Accomplissez une quête épique ou mieux.", dungeons = "Donjons visités\194\160: %d.", bosses = "Boss vaincus\194\160: %d.",
            hardBoss = "Vainquez un boss après être tombé devant lui.", kills = "Créatures vaincues\194\160: %d.", profs = "Métiers appris\194\160: %d.",
            skillStep = "Atteignez %d de compétence dans un métier.", pets = "Compagnons apprivoisés\194\160: %d.", petLevel = "Voyez un compagnon atteindre votre niveau.",
            companions = "Compagnons de route dont on se souvient\194\160: %d.", reunions = "Retrouvez quelqu'un d'un donjon.",
            guild = "Rejoignez une guilde.", party = "Rejoignez un groupe pour la première fois.",
            mounts = "Montures réunies\194\160: %d.", critters = "Mascottes réunies\194\160: %d.",
            gold = "Possédez %d pièces d'or.", repFriendly = "Devenez Amical avec une faction.", repHonored = "Devenez Honoré avec une faction.", repExalted = "Atteignez Exalté avec une faction.", bgWins = "Champs de bataille gagnés\194\160: %d.",
            chronShared = "Expéditions partagées avec la guilde\194\160: %d.", chronChapters = "Chapitres dans la chronique de la guilde\194\160: %d.",
            chronVoices = "Un chapitre raconté par %d membres de la guilde.", chronNotes = "Expéditions partagées avec un souvenir écrit\194\160: %d.",
        },
        NAMES_AT70 = { level60 = "Soixante, et la route continue" },
        NAMES = {
            quests800 = "Huit cents portes frappées", quests1500 = "Une vie écrite en courses", quests3000 = "Le plus long récit de la taverne",
            kills10000 = "Une moisson de dix mille", kills25000 = "Le registre du faucheur", bosses50 = "Cinquante trônes renversés", bosses100 = "Cent couronnes dans la poussière",
            dungeons15 = "Chez moi dans l'obscurité", dungeons30 = "Chaque cave, chaque crypte", zones25 = "La moitié du monde sous mes pas", zones35 = "Aucun coin laissé en blanc",
            flights30 = "Les maîtres de vol me connaissent", gold5000 = "La rançon d'un roi", critters50 = "Une ménagerie dans mes poches", mounts20 = "Une écurie digne d'un chef de guerre",
            days7 = "Une semaine de pages", days30 = "Un mois à la chandelle", days100 = "Cent jours à l'encre", days365 = "Une année dans le livre",
            zones3 = "Premiers horizons", zones8 = "Des bottes sur bien des routes", zones15 = "La carte porte mon nom",
            flights5 = "Une place au-dessus des nuages", flights15 = "Routes du ciel d'Azeroth",
            level10 = "Au-delà du premier seuil", level20 = "Un nom dans les tavernes", level30 = "La route dans les os",
            level40 = "L'heure de la monture", level50 = "La longue ascension", level60 = "Au sommet du monde",
            quests50 = "Courses et serments", quests150 = "Cent petites promesses", quests400 = "Le journal de quêtes est un livre",
            chains1 = "Une histoire menée à son terme", chains5 = "Cinq longues routes", rareQ = "Digne d'un sceau", epicQ = "Un récit pour les bardes",
            dungeons1 = "Vers les profondeurs", dungeons5 = "Toujours plus profond", bosses1 = "La première chute d'un ennemi", bosses10 = "Dix trônes renversés",
            hardBoss = "Victoire après le dur chemin", kills500 = "Un champ d'ennemis tombés", kills2500 = "La nature s'en souvient",
            profs1 = "Des mains qui apprennent", profs2 = "Deux métiers, une paire de mains", skill1 = "La marque de l'apprenti",
            skill2 = "La fierté du compagnon", skill3 = "Des mains d'expert", skill4 = "Maître du métier",
            pets1 = "Un ami de la nature", pets5 = "Une meute sur la route", pets10 = "Tout le bestiaire",
            petLevel = "Côte à côte, niveau pour niveau", companions1 = "La route a de la compagnie", companions5 = "Un cercle d'amis",
            reunions = "Vieille compagnie, retrouvée", guild = "Sous une seule bannière", party = "La force du nombre",
            mounts1 = "Le premier étrier", mounts5 = "Une écurie bien à moi", mounts10 = "Sabots, ailes et écailles",
            critters1 = "Un petit compagnon", critters10 = "Des poches pleines d'amis", critters25 = "Une petite arche de bestioles",
            gold10 = "Quelques bonnes pièces", gold100 = "Une bourse bien lourde", gold1000 = "Le trésor d'un dragon",
            repFriendly = "Un visage ami", repHonored = "Hôte d'honneur", repExalted = "Parmi les exaltés", bg1 = "Premier sang sur le champ", bg10 = "Une vie de bannières", bg50 = "Le registre du seigneur de guerre", level70 = "Deux mondes sous mes bottes",
            chron1 = "Un récit pour la grande salle", chron5 = "{g:Gardien|Gardienne} des récits de la guilde", chron15 = "{g:Chroniqueur|Chroniqueuse} de la guilde",
            chapters5 = "Une étagère de jours partagés", chapters20 = "Le grand livre de la salle", voices3 = "Plusieurs voix, un seul récit", notes5 = "De l'encre pour la mémoire",
        },
    },
}
UI_TEXT.esMX = UI_TEXT.esES
local UI = UI_TEXT[ns.LocaleKey()] or UI_TEXT.enUS
local TEX = "Interface\\AddOns\\Skald\\Textures\\"

-- The categories, with the page icon that stands for each.
local CATS = {
    { key = "road", icon = "ev_level" }, { key = "explorer", icon = "ev_zone" }, { key = "story", icon = "ev_quest" },
    { key = "war", icon = "ev_boss" }, { key = "craft", icon = "ev_profession" },
    { key = "beasts", icon = "ev_pet" }, { key = "company", icon = "ev_party" }, { key = "collection", icon = "ev_mount" },
    { key = "renown", icon = "st_gold" },
}

-- The goals: `fact` is read from the diary, `target` is what it must reach, `tier` is the rarity of the seal,
-- `secret` keeps the name hidden until the feat is done.
-- `since` is the version of the list in which a goal came: a diary that already looked at the list marks the ones that
-- came later quietly (no page, no notice), whatever they find already done.
local GOALS_VERSION = 7
local GOALS = {
    { id = "level10", cat = "road", tier = 1, fact = "level", target = 10, since = 2 },
    { id = "level20", cat = "road", tier = 2, fact = "level", target = 20, since = 2 },
    { id = "level30", cat = "road", tier = 3, fact = "level", target = 30, since = 2 },
    { id = "level40", cat = "road", tier = 3, fact = "level", target = 40, since = 2 },
    { id = "level50", cat = "road", tier = 4, fact = "level", target = 50, since = 2 },
    { id = "level60", cat = "road", tier = 5, fact = "level", target = 60, since = 2 },
    { id = "zones3", cat = "explorer", tier = 1, fact = "zones", target = 3, since = 2 },
    { id = "zones8", cat = "explorer", tier = 2, fact = "zones", target = 8, since = 2 },
    { id = "zones15", cat = "explorer", tier = 3, fact = "zones", target = 15, since = 2 },
    { id = "flights5", cat = "explorer", tier = 1, fact = "flights", target = 5 },
    { id = "flights15", cat = "explorer", tier = 3, fact = "flights", target = 15 },
    { id = "quests50", cat = "story", tier = 1, fact = "quests", target = 50, since = 3 },
    { id = "quests150", cat = "story", tier = 2, fact = "quests", target = 150, since = 3 },
    { id = "quests400", cat = "story", tier = 4, fact = "quests", target = 400, since = 3 },
    { id = "rareQ", cat = "story", tier = 2, fact = "rareQ", target = 1, since = 2 },
    { id = "epicQ", cat = "story", tier = 4, fact = "epicQ", target = 1, since = 2 },
    { id = "chains1", cat = "story", tier = 3, fact = "chains", target = 1, secret = true },
    { id = "chains5", cat = "story", tier = 4, fact = "chains", target = 5, secret = true },
    { id = "dungeons1", cat = "war", tier = 2, fact = "dungeons", target = 1, since = 2 },
    { id = "dungeons5", cat = "war", tier = 3, fact = "dungeons", target = 5, since = 2 },
    { id = "bosses1", cat = "war", tier = 2, fact = "bosses", target = 1, since = 2 },
    { id = "bosses10", cat = "war", tier = 4, fact = "bosses", target = 10, since = 2 },
    { id = "hardBoss", cat = "war", tier = 3, fact = "hardBoss", target = 1, secret = true },
    { id = "kills500", cat = "war", tier = 2, fact = "kills", target = 500, since = 2 },
    { id = "kills2500", cat = "war", tier = 4, fact = "kills", target = 2500, since = 2 },
    { id = "profs1", cat = "craft", tier = 1, fact = "profs", target = 1, since = 2 },
    { id = "profs2", cat = "craft", tier = 2, fact = "profs", target = 2, since = 2 },
    { id = "skill1", cat = "craft", tier = 1, fact = "skillStep", target = 1, mult = 75, since = 2 },
    { id = "skill2", cat = "craft", tier = 2, fact = "skillStep", target = 2, mult = 75, since = 2 },
    { id = "skill3", cat = "craft", tier = 3, fact = "skillStep", target = 3, mult = 75, since = 2 },
    { id = "skill4", cat = "craft", tier = 4, fact = "skillStep", target = 4, mult = 75, since = 2 },
    { id = "pets1", cat = "beasts", tier = 1, fact = "pets", target = 1 },
    { id = "pets5", cat = "beasts", tier = 2, fact = "pets", target = 5 },
    { id = "pets10", cat = "beasts", tier = 3, fact = "pets", target = 10 },
    { id = "petLevel", cat = "beasts", tier = 3, fact = "petLevel", target = 1 },
    { id = "companions1", cat = "company", tier = 2, fact = "companions", target = 1 },
    { id = "companions5", cat = "company", tier = 3, fact = "companions", target = 5 },
    { id = "reunions", cat = "company", tier = 3, fact = "reunions", target = 1, secret = true },
    { id = "guild", cat = "company", tier = 1, fact = "guild", target = 1, since = 2 },
    { id = "party", cat = "company", tier = 1, fact = "party", target = 1, since = 2 },
    { id = "mounts1", cat = "collection", tier = 2, fact = "mounts", target = 1, since = 3, coll = "mounts" },
    { id = "mounts5", cat = "collection", tier = 3, fact = "mounts", target = 5, since = 3, coll = "mounts" },
    { id = "mounts10", cat = "collection", tier = 4, fact = "mounts", target = 10, since = 3, coll = "mounts" },
    { id = "critters1", cat = "collection", tier = 1, fact = "critters", target = 1, since = 3, coll = "critters" },
    { id = "critters10", cat = "collection", tier = 2, fact = "critters", target = 10, since = 3, coll = "critters" },
    { id = "critters25", cat = "collection", tier = 3, fact = "critters", target = 25, since = 3, coll = "critters" },
    { id = "gold10", cat = "renown", tier = 1, fact = "gold", target = 10, since = 2 },
    { id = "gold100", cat = "renown", tier = 3, fact = "gold", target = 100, since = 2 },
    { id = "gold1000", cat = "renown", tier = 4, fact = "gold", target = 1000, since = 2 },
    { id = "repFriendly", cat = "renown", tier = 2, fact = "repFriendly", target = 1, since = 2 },
    { id = "repHonored", cat = "renown", tier = 3, fact = "repHonored", target = 1, since = 2 },
    { id = "repExalted", cat = "renown", tier = 5, fact = "repExalted", target = 1, since = 2 },
    -- the long haul (version 4): it takes weeks of play, or a year of pages
    { id = "quests800", cat = "story", tier = 4, fact = "quests", target = 800, since = 4 },
    { id = "quests1500", cat = "story", tier = 5, fact = "quests", target = 1500, since = 4 },
    { id = "quests3000", cat = "story", tier = 5, fact = "quests", target = 3000, since = 4 },
    { id = "kills10000", cat = "war", tier = 4, fact = "kills", target = 10000, since = 4 },
    { id = "kills25000", cat = "war", tier = 5, fact = "kills", target = 25000, since = 4 },
    { id = "bosses50", cat = "war", tier = 4, fact = "bosses", target = 50, since = 4 },
    { id = "bosses100", cat = "war", tier = 5, fact = "bosses", target = 100, since = 4 },
    { id = "dungeons15", cat = "war", tier = 4, fact = "dungeons", target = 15, since = 4 },
    { id = "dungeons30", cat = "war", tier = 5, fact = "dungeons", target = 30, since = 4 },
    { id = "zones25", cat = "explorer", tier = 3, fact = "zones", target = 25, since = 4 },
    { id = "zones35", cat = "explorer", tier = 4, fact = "zones", target = 35, since = 4 },
    { id = "flights30", cat = "explorer", tier = 3, fact = "flights", target = 30, since = 4 },
    { id = "gold5000", cat = "renown", tier = 5, fact = "gold", target = 5000, since = 4 },
    { id = "critters50", cat = "collection", tier = 4, fact = "critters", target = 50, since = 4, coll = "critters" },
    { id = "mounts20", cat = "collection", tier = 5, fact = "mounts", target = 20, since = 4, coll = "mounts" },
    { id = "days7", cat = "road", tier = 1, fact = "days", target = 7, since = 4 },
    { id = "days30", cat = "road", tier = 2, fact = "days", target = 30, since = 4 },
    { id = "days100", cat = "road", tier = 4, fact = "days", target = 100, since = 4 },
    { id = "days365", cat = "road", tier = 5, fact = "days", target = 365, since = 4 },
    -- the battlegrounds (version 5, for Forever's Darkspear Islands and the old fields): won matches the diary saw
    { id = "bg1", cat = "war", tier = 2, fact = "bgWins", target = 1, since = 5 },
    { id = "bg10", cat = "war", tier = 3, fact = "bgWins", target = 10, since = 5 },
    { id = "bg50", cat = "war", tier = 4, fact = "bgWins", target = 50, since = 5 },
    -- the Burning Crusade (version 6): a goal for the level cap of a client where it is seventy (listed only there)
    { id = "level70", cat = "road", tier = 5, fact = "level", target = 70, since = 6, cap = 70 },
    -- the Guild Chronicle (version 7): expeditions shared (each once), the chapters of the guild's book, its voices
    { id = "chron1", cat = "company", tier = 1, fact = "chronShared", target = 1, since = 7 },
    { id = "chron5", cat = "company", tier = 3, fact = "chronShared", target = 5, since = 7 },
    { id = "chron15", cat = "company", tier = 4, fact = "chronShared", target = 15, since = 7 },
    { id = "notes5", cat = "company", tier = 2, fact = "chronNotes", target = 5, since = 7 },
    { id = "chapters5", cat = "company", tier = 2, fact = "chronChapters", target = 5, since = 7 },
    { id = "chapters20", cat = "company", tier = 4, fact = "chronChapters", target = 20, since = 7 },
    { id = "voices3", cat = "company", tier = 3, fact = "chronVoices", target = 3, since = 7, secret = true },
}
-- Points follow the rarity of the seal (common .. legendary). They are worked out when shown, from the goals reached,
-- so a change of value needs no change to what is saved.
local POINTS = { 5, 10, 25, 50, 100 }
-- (The names of feats dropped from the list stay in the texts below: a page already written may name one.)
local GOAL_BY_ID = {}
for _, g in ipairs(GOALS) do GOAL_BY_ID[g.id] = g end

-- the name of a goal: sixty is the top of the world where the cap is sixty, and only a step where it is seventy
local function NameOf(id)
    local alt = UI.NAMES_AT70 and UI.NAMES_AT70[id]
    if alt and ns.MaxLevel and ns.MaxLevel() >= 70 then return alt end
    return UI.NAMES[id]
end
ns.GoalName = function(id) return NameOf(id) or tostring(id) end
ns.GoalPoints = function(id)
    local g = GOAL_BY_ID[id]
    return g and POINTS[g.tier] or nil
end
-- What the goals reached are worth, and what all of them are worth.
-- (the beasts are shown only to a hunter, or to whoever has had a pet: the same rule for the tab and the points)
-- A collection goal is listed only when this client's journal answered for it (or when it was already reached):
-- a system the client lacks would leave a goal that can never be done.
local function Listed(g, db)
    -- a goal of a level cap is listed where the client has that cap (or when it was already reached)
    if g.cap and not (db and db.goals and db.goals[g.id]) and (not ns.MaxLevel or ns.MaxLevel() < g.cap) then return false end
    if not g.coll then return true end
    if db and db.goals and db.goals[g.id] then return true end
    local c = SkaldAPI.Collections and SkaldAPI.Collections() or {}
    return (g.coll == "mounts" and c.mountsReady or g.coll == "critters" and c.petsReady) and true or false
end
local function CategoryShown(key, db)
    if key == "collection" then
        for _, g in ipairs(GOALS) do if g.cat == key and Listed(g, db) then return true end end
        return false
    end
    if key ~= "beasts" then return true end
    local isHunter = false
    pcall(function() isHunter = select(2, UnitClass("player")) == "HUNTER" end)
    if isHunter then return true end
    for _ in pairs((db and db.pets) or {}) do return true end
    return false
end
ns.GoalScore = function()
    local db = SkaldCharDB
    local done, all = 0, 0
    for _, g in ipairs(GOALS) do
        local p = POINTS[g.tier] or 0
        if not CategoryShown(g.cat, db) or not Listed(g, db) then p = 0 end
        all = all + p
        if db and db.goals and db.goals[g.id] then done = done + p end
    end
    return done, all
end
-- The title the points earn: the highest step reached.
ns.GoalTitle = function(points)
    local best
    for step in pairs(UI.TITLES) do
        if points >= step and (not best or step > best) then best = step end
    end
    return best and ns.Gendered(UI.TITLES[best]) or ""
end
ns.GoalList = GOALS
ns.GoalUI = UI

local function Count(t)
    local n = 0
    for _ in pairs(t or {}) do n = n + 1 end
    return n
end

-- What the diary knows, as numbers. Read from the saved diary, so goals already met by old pages count too.
local function Facts()
    local db = SkaldCharDB
    local f = {}
    if not db then return f end
    local stats = db.stats or {}
    local counts = stats.counts or {}
    f.zones = math.max(Count(db.visitedMaps), Count(db.visited))
    f.flights = Count(db.taxi)
    f.level = (UnitLevel and UnitLevel("player")) or 1
    f.quests = counts.quest or 0
    f.dungeons = counts.dungeon or 0
    f.bosses = counts.boss or 0
    f.kills = counts.kill or 0
    -- the game's own numbers, when it gives them (the diary's are an estimate for creatures)
    local exact = SkaldAPI.GameFacts and SkaldAPI.GameFacts() or {}
    if type(exact.kills) == "number" then f.kills = exact.kills end
    if type(exact.bosses) == "number" then f.bosses = math.max(f.bosses, exact.bosses) end
    if type(exact.dungeons) == "number" then f.dungeons = math.max(f.dungeons, exact.dungeons) end
    if type(exact.quests) == "number" then f.quests = math.max(f.quests, exact.quests) end
    f.mounts, f.critters, f.collReady = exact.mounts or 0, exact.critters or 0, exact.collReady
    f.profs = Count(db.skills)
    local best = 0
    for _, step in pairs(db.skills or {}) do if type(step) == "number" and step > best then best = step end end
    f.skillStep = best
    f.pets = Count(db.pets)
    -- gold held now (once a goal is reached it is kept, whatever is spent later) and the standings the diary has seen
    local copper = GetMoney and GetMoney()
    f.gold = type(copper) == "number" and math.floor(copper / 10000) or 0
    local friendly, honored, exalted = 0, 0, 0
    for _, standing in pairs(db.rep or {}) do
        if type(standing) == "number" then
            if standing >= 5 then friendly = friendly + 1 end
            if standing >= 6 then honored = honored + 1 end
            if standing >= 8 then exalted = exalted + 1 end
        end
    end
    f.repFriendly, f.repHonored, f.repExalted = friendly, honored, exalted
    f.companions = Count(db.companions)
    f.guild = (db.guild and 1) or 0
    f.party = (db.flags and db.flags.party) and 1 or 0
    f.bgWins = type(stats.bgWins) == "number" and stats.bgWins or 0
    local rare, epic = 0, 0
    for tier, n in pairs(stats.tiers or {}) do
        if type(tier) == "number" and type(n) == "number" then
            if tier >= 3 then rare = rare + n end
            if tier >= 4 then epic = epic + n end
        end
    end
    f.rareQ, f.epicQ = rare, epic
    -- Kept as the pages are written (Skald.lua, K.Tally), so they do not shrink when old pages leave the cap.
    f.chains, f.hardBoss = stats.chains or 0, stats.hardBoss or 0
    f.petLevel, f.reunions = stats.petLevel or 0, stats.reunions or 0
    f.guild = stats.guild
    f.days = stats.daysN or 0
    -- the Guild Chronicle (ChronicleTab.lua): what this character shared, and the guild's book
    local okC, chron = pcall(function() return ns.ChronicleTab and ns.ChronicleTab.GoalFacts and ns.ChronicleTab.GoalFacts() end)
    if okC and type(chron) == "table" then for k, v in pairs(chron) do f[k] = v end end
    return f
end
ns.GoalFacts = Facts

-- Looks for goals newly reached. The first look only marks the ones already reached (no pages); after that
-- each goal reached is written as a page.
local function Check()
    local db = SkaldCharDB
    if not db or not SkaldAPI or not SkaldAPI.AddEntry then return end
    db.goals = db.goals or {}
    local silent = not db.goalsInit
    local seenVersion = db.goalsVer or 1
    local facts = Facts()
    for _, g in ipairs(GOALS) do
        -- a collection is read only once the game's journal has answered (an unloaded journal is not an empty one)
        if not db.goals[g.id] and (facts[g.fact] or 0) >= g.target and Listed(g, db) then
            -- a goal that came with a later version of the list is marked quietly the first time it is looked at;
            -- so is a collection the first time the journal is read (what was owned before the diary is no feat of today)
            local quiet = silent or seenVersion < (g.since or 1) or (g.coll and not db.collInit)
            -- a standing or a pet the game gave at the start (a night elf is Friendly with Darnassus from the first day)
            -- is read a few minutes after the first page: it is no feat of the diary
            if not quiet and (g.cat == "collection" or g.cat == "renown")
                and (not (db.stats and db.stats.first) or time() - db.stats.first < 900) then   -- no page yet: the diary is only opening
                local okLevel, level = pcall(UnitLevel, "player")   -- only a new character: not one that began the diary at level 40
                if okLevel and type(level) == "number" and level <= 5 then quiet = true end
            end
            db.goals[g.id] = { t = time(), retro = quiet or nil }
            if not quiet then
                SkaldAPI.AddEntry("goal", g.id, nil, { tier = g.tier, m = false, x = false, y = false })
            end
        end
    end
    if facts.collReady then db.collInit = true end
    db.goalsInit = true
    db.goalsVer = GOALS_VERSION
end
ns.CheckGoals = Check

-- What a goal reached was about: a line naming the quest, the boss, the companion, and the page it is written
-- on (to open it in the book). Read from the pages of the diary, so goals reached before it counted have it too.
local function Evidence(g, db)
    local entries = db.entries or {}
    local function nth(match, n)
        local c = 0
        for _, e in ipairs(entries) do
            if match(e) then
                c = c + 1
                if c == n then return e end
            end
        end
    end
    local fact = g.fact
    local e
    if fact == "chains" then
        e = nth(function(x) return x.kind == "quest" and (x.cend or 0) >= 2 end, g.target)
        if e then return string.format(UI.EVID.chain, tostring(e.arg), e.cend), e end
    elseif fact == "hardBoss" then
        e = nth(function(x) return x.kind == "boss" and (x.tries or 0) >= 1 end, g.target)
        if e then return string.format(UI.EVID.hard, tostring(e.arg), e.tries), e end
    elseif fact == "reunions" then
        e = nth(function(x) return x.kind == "reunion" end, g.target)
        if e then return string.format(UI.EVID.reunion, tostring(e.arg)), e end
    elseif fact == "pets" then
        e = nth(function(x) return x.kind == "tame" end, g.target)
        if e then
            local rec = db.pets and db.pets[tostring(e.arg)]
            local fam = rec and rec.fam or e.fam
            if ns.FamilyLabel then fam = ns.FamilyLabel(fam) end
            if type(fam) == "string" and fam ~= "" and fam:lower() ~= tostring(e.arg):lower() then
                return string.format(UI.EVID.pet, tostring(e.arg), fam), e
            end
            return tostring(e.arg), e
        end
    elseif fact == "petLevel" then
        e = nth(function(x) return x.kind == "tame" and x.sub == "level" end, g.target)
        if e then return string.format(UI.EVID.petlevel, tostring(e.arg)), e end
    elseif fact == "companions" then
        local names = {}
        for name, c in pairs(db.companions or {}) do names[#names + 1] = { name, c.first or 0 } end
        table.sort(names, function(a, b) if a[2] ~= b[2] then return a[2] < b[2] end return a[1] < b[1] end)
        local list = {}
        for i = 1, math.min(#names, g.target, 5) do list[#list + 1] = names[i][1] end
        if #list > 0 then return string.format(UI.EVID["with"], table.concat(list, ", ")) end
    end
end

-- Pages and counters change often: one look a moment after the last change is enough.
local refreshTab
local pending = false
SkaldAPI.entryHook = function(kind)
    if kind == "goal" or pending then return end
    pending = true
    C_Timer.After(2, function()
        pending = false
        pcall(Check)
        if refreshTab then pcall(refreshTab) end
    end)
end

-- The tab: the categories on the left page, the goals of the chosen one on the right page. -------------------
local function BuildGoalsTab(panel)
    local CW = SkaldAPI.CW or 342
    local RIGHT_X = SkaldAPI.RIGHT_X or 402
    local body = SkaldAPI.C_BODY or { 0.24, 0.16, 0.09 }
    local head = SkaldAPI.C_HEAD or { 0.43, 0.12, 0.10 }
    local muted = SkaldAPI.C_MUTED or { 0.42, 0.29, 0.17 }
    local sealPath = "Interface\\AddOns\\Skald\\Textures\\seal"

    SkaldAPI.PageHeading(panel, UI.TAB, 0, L.EDITORIAL.GOALS)
    local total, titleLine, pointsBar, header   -- the band under the heading, made once the bar is defined
    local rightTitle = SkaldAPI.PageHeading(panel, "", RIGHT_X, L.EDITORIAL.GOALS)

    -- A bar: the frame of the picture over a gold fill.
    local function MakeBar(parent, width, height)
        local bar = CreateFrame("Frame", nil, parent)
        bar:SetSize(width, height)
        -- the brass frame fills 85% of its picture (434 of 512 across), so the picture is drawn wider than the bar
        bar.frame = bar:CreateTexture(nil, "ARTWORK")
        bar.frame:SetSize(width * 512 / 434, height + 3)
        bar.frame:SetPoint("TOPLEFT", -width * 40 / 434, 1)
        bar.frame:SetTexture(TEX .. "ui_bar_frame")
        ns.ThemeTint(bar.frame, "metal")
        bar.fill = bar:CreateTexture(nil, "OVERLAY")
        bar.fill:SetTexture(TEX .. "ui_bar_fill")
        ns.ThemeTint(bar.fill, "metal", 0.84, 0.75, 0.57)
        bar.leftCap = bar:CreateTexture(nil, "OVERLAY")
        bar.leftCap:SetTexture(TEX .. "bar_cap_left")
        ns.ThemeTint(bar.leftCap, "metal", 0.84, 0.75, 0.57)
        bar.rightCap = bar:CreateTexture(nil, "OVERLAY")
        bar.rightCap:SetTexture(TEX .. "bar_cap_right")
        ns.ThemeTint(bar.rightCap, "metal", 0.84, 0.75, 0.57)
        bar.fill:SetPoint("TOPLEFT", 9, -4)
        bar.fill:SetHeight(height - 8)   -- inside the dark track, clear of the rim of the frame
        bar.max = width - 18
        function bar:Set(fraction)
            fraction = math.max(0, math.min(1, fraction or 0))
            local w = self.max * fraction
            local h = height - 8
            local cap = math.min(h, w / 2)
            local shown = fraction > 0
            self.leftCap:ClearAllPoints()
            self.leftCap:SetPoint("TOPLEFT", 9 - cap / 2, -4 + (h - cap) / 2)
            self.leftCap:SetSize(cap, cap)
            self.leftCap:SetShown(shown)
            self.rightCap:ClearAllPoints()
            self.rightCap:SetPoint("TOPLEFT", 9 + w - cap / 2, -4 + (h - cap) / 2)
            self.rightCap:SetSize(cap, cap)
            self.rightCap:SetShown(shown)
            local middle = math.max(0, w - cap)   -- from the middle of one cap to the middle of the other
            self.fill:SetPoint("TOPLEFT", 9 + cap / 2, -4)
            self.fill:SetWidth(middle)
            self.fill:SetTexCoord(0, math.min(1, middle / 256), 0, 1)
            self.fill:SetShown(middle > 0)
        end
        return bar
    end

    -- The band under the heading: the title the points earn, the goals and points, and a bar toward the next title.
    header = CreateFrame("Frame", nil, panel)
    header:SetSize(CW, 48)
    header:SetPoint("TOPLEFT", 0, -54)   -- below the common title, caption and divider
    header:EnableMouse(true)
    local emblem = header:CreateTexture(nil, "ARTWORK")
    emblem:SetSize(26, 26)
    titleLine = header:CreateFontString(nil, "OVERLAY", "SkaldSec")
    titleLine:SetPoint("TOP", 0, 0)
    titleLine:SetWidth(CW)
    titleLine:SetJustifyH("CENTER")
    ns.ThemeText(titleLine, head[1], head[2], head[3])
    total = header:CreateFontString(nil, "OVERLAY", "SkaldSmall")
    total:SetPoint("TOP", 0, -18)
    total:SetWidth(CW)
    total:SetJustifyH("CENTER")
    ns.ThemeText(total, muted[1], muted[2], muted[3])
    pointsBar = MakeBar(header, CW - 70, 14)
    pointsBar:SetPoint("TOP", 0, -33)
    header:SetScript("OnEnter", function(self)
        if not self.nextTitle then return end
        GameTooltip:SetOwner(self, "ANCHOR_BOTTOM")
        GameTooltip:AddLine(string.format(UI.NEXT_TITLE, self.nextTitle, self.nextAt), 1, 0.82, 0, true)
        GameTooltip:Show()
    end)
    header:SetScript("OnLeave", function() GameTooltip:Hide() end)

    local categoryRows, goalRows = {}, {}
    local chosen = 1
    local goalPage, goalPages = 1, 1   -- the right page shows seven goals at a time: a long category goes over more pages
    local visibleCats

    for i, cat in ipairs(CATS) do
        local row = CreateFrame("Button", nil, panel)
        row:SetSize(CW, 38)
        row:SetPoint("TOPLEFT", 0, -108 - (i - 1) * 40)
        row.icon = row:CreateTexture(nil, "ARTWORK")
        row.icon:SetSize(30, 30)
        row.icon:SetPoint("LEFT", 4, 0)
        row.icon:SetTexture(TEX .. cat.icon)
        row.name = row:CreateFontString(nil, "OVERLAY", "SkaldBody")
        row.name:SetPoint("TOPLEFT", 44, -4)
        ns.ThemeText(row.name, body[1], body[2], body[3])
        row.name:SetText(UI.CATS[cat.key])
        row.count = row:CreateFontString(nil, "OVERLAY", "SkaldSmall")
        row.count:SetPoint("TOPRIGHT", -6, -6)
        ns.ThemeText(row.count, muted[1], muted[2], muted[3])
        row.bar = MakeBar(row, CW - 54, 14)
        row.bar:SetPoint("BOTTOMLEFT", 44, 4)
        row.mark = row:CreateTexture(nil, "BACKGROUND")
        -- the brush stroke of ink under the chosen category (its picture has a clear margin: 433 of 512 across)
        row.mark:SetSize(CW * 512 / 433, 44)
        row.mark:SetPoint("LEFT", row, "LEFT", -CW * 39 / 433, 0)
        row.mark:SetTexture(TEX .. "ui_ink")
        row.mark:Hide()
        row:SetScript("OnClick", function() chosen = i; goalPage = 1; if refreshTab then refreshTab() end end)
        row.cat = cat
        categoryRows[i] = row
    end

    for i = 1, 7 do
        local row = CreateFrame("Button", nil, panel)
        row:SetSize(CW, 50)
        row:SetPoint("TOPLEFT", RIGHT_X, -52 - (i - 1) * 52)
        row.icon = row:CreateTexture(nil, "ARTWORK")
        row.icon:SetSize(36, 36)
        row.icon:SetPoint("TOPLEFT", 0, -4)
        row.name = row:CreateFontString(nil, "OVERLAY", "SkaldBody")
        row.name:SetPoint("TOPLEFT", 46, -2)
        row.name:SetWidth(CW - 50)
        row.name:SetJustifyH("LEFT")
        -- the points: one column on the right edge (the gem and the number, no "pts": the heading says points); the
        -- count of the goal sits under it on the same edge, level with the bar
        row.points = row:CreateFontString(nil, "OVERLAY", "SkaldSec")
        -- a block aligned to the left at 62 px from the right edge: the gem, the number touching it, and the count
        -- starting on the same vertical as the gem
        row.points:SetWidth(36)
        row.points:SetJustifyH("LEFT")
        row.points:SetPoint("TOPLEFT", row, "TOPRIGHT", -38, -3)
        row.gem = row:CreateTexture(nil, "ARTWORK")
        row.gem:SetSize(20, 20)
        row.gem:SetPoint("RIGHT", row.points, "LEFT", -4, 0)
        row.gem:SetTexture(TEX .. "pt_gem")
        row.name:SetWidth(CW - 116)
        row.desc = row:CreateFontString(nil, "OVERLAY", "SkaldSmall")
        row.desc:SetPoint("TOPLEFT", 46, -20)
        row.desc:SetWidth(CW - 50)
        row.desc:SetWordWrap(false)
        row.desc:SetHeight(12)
        row.desc:SetJustifyH("LEFT")
        ns.ThemeText(row.desc, muted[1], muted[2], muted[3])
        row.bar = MakeBar(row, CW - 116, 14)
        row.bar:SetPoint("TOPLEFT", 46, -34)
        row.count = row:CreateFontString(nil, "OVERLAY", "SkaldSmall")
        row.count:SetWidth(62)
        row.count:SetJustifyH("LEFT")
        row.count:SetPoint("LEFT", row, "TOPRIGHT", -62, -41)
        ns.ThemeText(row.count, muted[1], muted[2], muted[3])
        row.hover = row:CreateTexture(nil, "BACKGROUND")
        row.hover:SetAllPoints()
        ns.ThemeFill(row.hover, 0.43, 0.12, 0.10, 0.08, "hover")
        row.hover:Hide()
        row:SetScript("OnEnter", function(self)
            if not self.worth then return end
            self.hover:Show()
            GameTooltip:SetOwner(self, "ANCHOR_TOP")
            GameTooltip:AddLine(self.title or "", 1, 0.82, 0)
            GameTooltip:AddLine(string.format(UI.WORTH, self.worth), 0.8, 0.8, 0.8)
            GameTooltip:AddLine(self.evidence or self.desc:GetText() or "", 1, 1, 1, true)
            if self.entry then GameTooltip:AddLine(UI.OPEN_HINT, 0.7, 0.7, 0.7, true) end
            GameTooltip:Show()
        end)
        row:SetScript("OnLeave", function(self) self.hover:Hide(); GameTooltip:Hide() end)
        row:SetScript("OnClick", function(self)
            if self.entry and SkaldAPI.OpenEntry then SkaldAPI.OpenEntry(self.entry) end
        end)
        goalRows[i] = row
    end

    refreshTab = function()
        local db = SkaldCharDB
        if not db then return end
        local facts = Facts()
        local done = db.goals or {}
        local totalDone, totalAll = 0, 0
        -- the categories (the beasts only for a hunter, or whoever has had a pet)
        local shown = 0
        visibleCats = {}
        for i, row in ipairs(categoryRows) do
            local cat = row.cat
            local show = CategoryShown(cat.key, db)
            local n, d = 0, 0
            for _, g in ipairs(GOALS) do
                if g.cat == cat.key and Listed(g, db) then n = n + 1; if done[g.id] then d = d + 1 end end
            end
            row:SetShown(show)
            if show then
                shown = shown + 1
                visibleCats[#visibleCats + 1] = i
                row:ClearAllPoints()
                row:SetPoint("TOPLEFT", 0, -108 - (shown - 1) * 40)
                row.count:SetText(string.format(UI.OF, d, n))
                SkaldAPI.FitLabel(row.name, UI.CATS[cat.key], CW - 112, { "SkaldBody", "SkaldControl", "SkaldSmall" })
                row.bar:Set(n > 0 and d / n or 0)
                totalDone, totalAll = totalDone + d, totalAll + n
            end
        end
        local earned, possible = ns.GoalScore()
        total:SetText(string.format(UI.TOTAL, totalDone, totalAll) .. "  -  " .. string.format(UI.POINTS, earned, possible))
        titleLine:SetText(ns.GoalTitle(earned))
        -- the emblem of the title sits before it (the steps in order: one emblem for each)
        local steps = {}
        for step in pairs(UI.TITLES) do steps[#steps + 1] = step end
        table.sort(steps)
        local rank = 1
        for i, step in ipairs(steps) do if earned >= step then rank = i end end
        emblem:SetTexture(TEX .. "pt_title" .. (rank - 1))
        local tw = titleLine.GetStringWidth and titleLine:GetStringWidth()
        if type(tw) ~= "number" then tw = 80 end
        emblem:ClearAllPoints()
        emblem:SetPoint("RIGHT", titleLine, "CENTER", -tw / 2 - 5, 0)
        local current, nextAt = 0, nil
        for step in pairs(UI.TITLES) do
            if step <= earned and step > current then current = step end
            if step > earned and (not nextAt or step < nextAt) then nextAt = step end
        end
        pointsBar:Set(nextAt and (earned - current) / (nextAt - current) or 1)
        header.nextAt = nextAt
        header.nextTitle = nextAt and ns.Gendered(UI.TITLES[nextAt]) or nil
        if not categoryRows[chosen] or not categoryRows[chosen]:IsShown() then chosen = visibleCats[1] or 1 end
        for i, row in ipairs(categoryRows) do row.mark:SetShown(i == chosen) end

        -- the goals of the chosen category
        local cat = CATS[chosen]
        rightTitle:SetHeading(UI.CATS[cat.key], L.EDITORIAL.GOALS)
        local list = {}
        for _, g in ipairs(GOALS) do if g.cat == cat.key and Listed(g, db) then list[#list + 1] = g end end
        local perPage = #goalRows
        local pages = math.max(1, math.ceil(#list / perPage))
        goalPage = math.max(1, math.min(goalPage, pages))
        goalPages = pages
        for i, row in ipairs(goalRows) do
            local g = list[(goalPage - 1) * perPage + i]
            if not g then
                row:Hide()
            else
                row:Show()
                local rec = done[g.id]
                local value = facts[g.fact] or 0
                local target = g.target
                row.evidence, row.entry = nil, nil
                row.worth, row.title = (not g.secret or rec) and (POINTS[g.tier] or 0) or nil, NameOf(g.id)
                row.points:SetText((g.secret and not rec) and "?" or tostring(POINTS[g.tier] or 0))
                if rec then
                    ns.ThemeText(row.points, head[1], head[2], head[3])
                    row.gem:SetAlpha(1)
                else
                    ns.ThemeText(row.points, muted[1], muted[2], muted[3])
                    row.gem:SetAlpha(0.45)
                end
                -- a goal still to do shows its seal faded and without colour; one reached shows it in full
                pcall(row.icon.SetDesaturated, row.icon, not rec and not g.secret)
                if rec then
                    row.icon:SetTexture(TEX .. "goal_medal" .. g.tier)
                    row.icon:SetAlpha(1)
                    row.name:SetText(NameOf(g.id))
                    ns.ThemeText(row.name, head[1], head[2], head[3])
                    local line, entry = Evidence(g, db)
                    row.evidence, row.entry, row.title = line, entry, NameOf(g.id)
                    row.desc:SetText(line or (rec.retro and UI.BEFORE or string.format(UI.DONE_ON, date(UI.DATE, rec.t or time()))))
                    row.bar:Set(1)
                    row.count:SetText((not rec.retro and rec.t) and date(UI.DATE, rec.t) or "")
                elseif g.secret then
                    row.icon:SetTexture(TEX .. "goal_locked")
                    row.icon:SetAlpha(0.8)
                    row.name:SetText(UI.SECRET)
                    ns.ThemeText(row.name, muted[1], muted[2], muted[3])
                    row.desc:SetText(UI.SECRET_HINT)
                    row.bar:Set(0)
                    row.count:SetText("")
                else
                    row.icon:SetTexture(TEX .. "goal_medal" .. g.tier)
                    row.icon:SetAlpha(0.6)
                    row.name:SetText(NameOf(g.id))
                    ns.ThemeText(row.name, body[1], body[2], body[3])
                    local shownTarget = target * (g.mult or 1)
                    row.desc:SetText(string.format(UI.FACT[g.fact], shownTarget))
                    row.bar:Set(math.min(value, target) / target)
                    row.count:SetText(string.format(UI.OF, math.min(value, target) * (g.mult or 1), shownTarget))
                end
                SkaldAPI.FitLabel(row.name, row.name:GetText(), CW - 116, { "SkaldBody", "SkaldControl", "SkaldSmall" })
            end
        end
    end
    local baseRefresh = refreshTab
    refreshTab = function()
        baseRefresh()
        if SkaldAPI.RefreshFooter then SkaldAPI.RefreshFooter() end
    end
    pcall(Check)
    -- the corners and the wheel of the book turn the pages of the chosen category, as they do in the Saga
    local pager = {
        Turn = function(delta) goalPage = math.max(1, math.min(goalPages, goalPage + delta)) end,
        CanPrev = function() return goalPage > 1 end,
        CanNext = function() return goalPage < goalPages end,
        Current = function() return goalPage end,
        Count = function() return goalPages end,
    }
    return refreshTab, pager
end

SkaldAPI.AddTab("goals", UI.TAB, BuildGoalsTab)

-- The first look is scheduled by the login maintenance queue (marks existing goals without pages).
