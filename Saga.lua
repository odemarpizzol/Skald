-- Skald: the Saga. The whole diary told as one short book of chapters, in the first person, from what the diary
-- already knows (pages, counters, the game's own statistics, companions, goals). Nothing is stored: the text is built
-- when asked, so a change of language rewrites it, and the same diary always gives the same Saga (each phrase is
-- picked by a hash of stable data, never by chance).
--
-- Loaded after Goals.lua: it uses SkaldAPI (AddTab, PageHeading, GameFacts...) and the saved diary SkaldCharDB.
local _, ns = ...

-- Tags: {name} {race} {class} {date} {place} {level} {days} {n} {boss} {tries} {names} {points} {title} {pages},
-- {g:he|she} for words that agree with the one who speaks, and {#n:quest|quests} for a number with its noun (the
-- singular for one). A bare number ("the count is {n}") is kept for a few phrases only: a Saga that counted in
-- every chapter would read like a ledger.
local TEXT = {
    deDE = {
        TAB = "Saga",
        LISTEN = "Vorlesen",
        STOP = "Anhalten",
        EMPTY = "Die Saga beginnt mit der ersten Seite.",
        AND = " und ",
        DATE = "%d.%m.%Y",
        TITLES = {
            prologue = "Prolog",
            road = "Der Weg",
            stories = "Aufträge und Eide",
            war = "Gestürzte Throne",
            falls = "Die Stürze",
            company = "Weggefährten",
            marks = "Siegel und Ansehen",
            epilogue = "Epilog",
        },
        POOLS = {
            prologue = {
                "Mein Name ist {name}. Mein Volk: {race}; meine Berufung: {class}. Am {date} schrieb ich die erste Seite. Ihr Anfang trug den Namen {place}; wohin der Weg führen würde, ahnte ich nicht.",
                "Am {date} nahm ich erstmals die Feder zur Hand. Der Ort hieß {place}. {name} – {race}, {class}: Damals war das nur ein Name. Mit jeder Seite bedeutet er mehr.",
                "Jede Saga beginnt im Kleinen. Meine begann am {date} mit einer Seite, die den Ortsnamen {place} trägt. Ich, {name}, {race} von Geburt, folgte dem Weg als {class}. Die Reise sollte nicht vergessen werden.",
                "Ich brach nicht auf, um eine Geschichte zu werden. Am {date} begann ich zu schreiben; der Anfang hieß {place}. Ich ging als {class} meinen Weg, und die Geschichte folgte der Feder.",
                "Man wird sagen, diese Geschichte beginne mit dem Tagebuch. So ist es: {place}, {date}. Als {class} hatte ich noch zu lernen, was der Weg von mir verlangen würde.",
                "Es sei festgehalten: Am {date} öffnete ich, {name}, dieses Buch. Der Ort: {place}. Mein Volk: {race}; mein Weg: {class}. Eine Tasche, ein Name und eine lange Reise lagen vor mir.",
                "Die erste Seite trägt das Datum {date} und den Ortsnamen {place}. Ich war damals {class}, wie heute. Doch nun habe ich eine Geschichte, die davon zeugt.",
                "Vor der Legende stand die erste Seite: {place}, {date}, mein Name {name}, mein Weg als {class}. Kleine, wahre Dinge, aus denen jede Saga besteht.",
            },
            birth = {
                "Mein Name ist {name}. Volk: {race}; Berufung: {class}. Mein Geburtsort: {home}; meine Heimat: {land}. Alles, was ich seither tat, nahm dort seinen Anfang.",
                "Mein Leben begann an einem Ort namens {home}, meine Heimat trägt den Namen {land}. Ein kleiner Anfang für eine Geschichte, die mit jeder Seite wuchs.",
                "Jedes Volk hat seinen Anfang. Meiner trägt zwei Namen: {home} und {land}. Der Weg führt davon fort, doch die Rückkehr vergisst er nie ganz.",
                "{name} – {race}, {class}. Mein Geburtsort: {home}; meine Heimat: {land}. Mehr wusste man damals kaum über mich als diese Namen.",
                "Es sei erzählt, wo alles begann: {home}, {land}, unter den Meinen, mit einem Namen, einer Tasche und einem langen Weg, den ich erst lernen musste.",
                "Eine Saga soll dort beginnen, wo ihr erstes Leben begann. Meine nennt zwei Namen, {home} und {land}: Dort sah ich, {name}, zum ersten Mal den Himmel.",
                "Vor den Wegen und den Quests standen zwei Namen: {home} und {land}. Dort tat ich, {name}, die ersten Schritte auf meinem Weg als {class}.",
                "Mein Geburtsort heißt {home}, und meine Heimat heißt {land}. Was immer die Reise aus mir macht: Dort komme ich her.",
            },
            firstPage = {
                "Die erste Seite dieses Tagebuchs schrieb ich am {date}. Sie trägt den Ortsnamen {place}.",
                "Am {date} begann ich zu schreiben. Der Anfang hieß {place}; seither habe ich nicht aufgehört.",
                "Dieses Tagebuch öffnet sich mit einer ersten Seite: {date}, {place}.",
                "Am {date} berührte meine Feder erstmals das Papier. Der Ort: {place}.",
                "Am {date} entschied ich, dass der Weg ein Buch verdient. Der erste Ortsname darin lautet {place}.",
                "Diese Aufzeichnungen beginnen am {date}. Ihr erster Ort heißt {place}.",
                "Die erste Zeile dieses Buchs entstand am {date}; über ihr steht {place}.",
                "Seit dem {date} bewahrt Papier meinen Weg. Sein erster Name: {place}.",
            },
            road = {
                "Stufe um Stufe erteilte mir der Weg seine Lektionen. Nun habe ich Stufe {level} erreicht. Den letzten Aufstieg verbinde ich mit {place}.",
                "Diese Seite findet mich auf Stufe {level}. Der letzte Ort meines Wachsens heißt {place}. Ich bin seit {#days:Tag|Tagen} unterwegs.",
                "Ich habe mich nicht gehetzt, und ich bin nicht stehen geblieben: Stufe {level}, {#days:Tag|Tage} auf dem Weg, der letzte Ort: {place}.",
                "Der Weg misst niemanden in Jahren, sondern in Schritten. Meine führten mich bis Stufe {level}. Der letzte davon trägt den Namen {place}.",
                "Jede Stufe war eine Tür, und die letzte hieß {place}. Auf ihrer anderen Seite erwartete mich Stufe {level}.",
                "Wie weit ich gekommen bin? Bis Stufe {level}; der letzte Abschnitt hieß {place}. Wie lange ich schon reise? Diese Seiten zählen {#days:Tag|Tage}.",
                "Ich messe den Weg in Stufen. Heute zeigt das Maß {level}. Der letzte Anstieg trägt den Namen {place}; die erste Seite ist {#days:Tag|Tage} alt.",
                "Kräftige Beine, leichtes Gepäck, Stufe {level}. Ein Name erinnert mich an mein letztes Wachsen: {place}. Ich schreibe seit {#days:Tag|Tagen}.",
            },
            stories = {
                "Quests waren die Seiten meiner Tage: Botengänge, Eide und gehaltene Versprechen. Ich brachte {#n:Quest|Quests} zu Ende.",
                "Jede Quest ist ein Versprechen. Ich versuchte, sie alle zu halten: bisher {#n:erfülltes Versprechen|erfüllte Versprechen}.",
                "Manche Aufgaben waren klein, manche wurden erzählenswert. Zusammen ergeben sie {#n:Quest|Quests}; keine möchte ich missen.",
                "Ich wies niemanden ab, der eine helfende Hand brauchte. Das Buch bezeugt {#n:abgeschlossene Quest|abgeschlossene Quests}, vom ersten Botengang bis zum letzten Auftrag.",
                "Ein Weg besteht aus Aufträgen. {#n:Quest|Quests} habe ich erfüllt und abgezeichnet; jede davon veränderte meinen Schritt.",
                "Fragt die Dörfer, was ich für sie tat, und sie werden von Aufträgen erzählen. Ich kann die Zahl nennen: {n}.",
                "Das Questlog ist ein eigenes Buch. Es bewahrt {#n:abgeschlossenen Eintrag|abgeschlossene Einträge}. Ich trage sie mit leichtem Gepäck.",
                "Heldentum heißt, einem Ruf zu folgen. Ich habe {#n:Mal|Mal} geantwortet, und die Rufe sind noch nicht verstummt.",
            },
            war = {
                "Manche Gegner fallen nicht allein durch ein Schwert. Es braucht Geduld, Freunde und einen dritten Versuch. Ich bezwang {#n:großen Gegner|große Gegner}.",
                "Ich stand in Hallen, deren Wände jeden Schlag kennen. Ich ließ {#n:bezwungenen Boss|bezwungene Bosse} hinter mir.",
                "Ein Boss ist eine Frage des Dungeons. Ich antwortete mit Stahl und Gemeinschaft, bisher {#n:Mal|Mal}.",
                "Sie verteidigten ihre Throne mit allem, was sie hatten. Es reichte nicht. Ich sah {#n:Thron|Throne} leer werden.",
                "Die Kriegshörner der tiefen Hallen klingen nun auch für mich. Bezwungene Bosse: {n}.",
                "Ich kam in die Tiefe, um mich zu prüfen, und wurde geprüft. Unter meinen Gegnern liegen {#n:bezwungener Champion|bezwungene Champions}.",
                "Blut, Lärm und dann die Stille nach dem Sturz eines großen Gegners. Diese Stille hörte ich {#n:Mal|Mal}.",
                "In meinen Liedern klingt stets auch Waffenlärm. Sie erzählen vom Ende großer Widersacher: {n}.",
            },
            warHard = {
                "{boss} gab nicht leicht nach. Ich fiel und stand wieder auf; der Sieg kostete {#tries:Sturz|Stürze}.",
                "Von allen großen Gegnern verlangte {boss} mir am meisten ab: {#tries:Sturz|Stürze}, ehe endlich Ruhe eintrat.",
                "{boss} lehrte mich erst Demut und dann den Sieg. Der Preis: {#tries:Sturz|Stürze}.",
                "An {boss} erinnere ich mich am deutlichsten: {#tries:verlorener Versuch|verlorene Versuche} vor dem Sieg.",
                "Der Sieg über {boss} schmeckte umso süßer nach jenem Weg. Er zählte {#tries:Sturz|Stürze}.",
                "Manche Siege sind leicht. Der über {boss} war es nicht, und ich möchte ihn nicht anders, mit {#tries:Sturz|Stürzen} davor.",
                "Von {boss} wird man erzählen, dass dieser Gegner mich beinahe bezwang: {#tries:Sturz|Stürze} vor dem Sieg.",
                "{boss} stand vor dem nächsten Kapitel und forderte Tribut: {#tries:Sturz|Stürze}. Ich zahlte und ging weiter.",
            },
            falls = {
                "Ich bin gefallen und werde es nicht verschweigen: insgesamt {#n:Sturz|Stürze}.",
                "Heldentum misst sich am Aufstehen ebenso wie am Ruhm. Ich erhob mich nach {#n:Sturz|Stürzen}.",
                "Der Tod ist niemandem auf diesem Weg fremd geblieben. Ich begegnete ihm {#n:Mal|Mal}.",
                "Auf meinem Weg fiel ich {#n:Mal|Mal}. Die Stürze liegen hinter mir; ihre Lektionen bleiben.",
                "Nicht jede Seite erzählt einen Triumph. Manche bewahren die Stille nach einem Sturz: {#n:Seite|Seiten} insgesamt.",
                "Jedes Mal stand ich wieder auf, nach insgesamt {#n:Sturz|Stürzen}.",
                "Jeder Sturz hinterließ eine Lektion: {#n:Lektion|Lektionen}, auf die harte Weise gelernt.",
                "Ich lag häufiger am Boden, als ich zugeben möchte: {#n:Sturz|Stürze}, und keiner kam ohne Grund.",
            },
            fallsPlace = {
                "Den häufigsten Stürzen gab dieser Ort seinen Namen: {place}.",
                "Meine härteste Lektion trug den Namen {place}.",
                "Nirgendwo rief der Tod lauter als an jenem Ort: {place}.",
                "Das Land, das mir am meisten abverlangte, heißt {place}.",
                "Diesen Boden kenne ich vom Liegen allzu gut: {place}.",
                "Kein Land nahm mir mehr als dieses: {place}.",
                "Wenn ich wieder falle, dann lieber nicht an diesem Ort: {place}.",
                "Fragt mich, wo es am meisten schmerzte, und ich antworte: {place}.",
            },
            company = {
                "Ich ging nicht allein. An {#n:Gesicht|Gesichter} auf meinem Weg möchte ich mich erinnern.",
                "Gesellschaft macht den Weg leichter. Ich bewahre {#n:Weggefährten|Weggefährten} in meiner Erinnerung.",
                "Namen zählen mehr als Gold. Mein Tagebuch bewahrt {#n:Namen|Namen} von Gefährten, die neben mir gingen.",
                "Manche Fremden bleiben im Gedächtnis, weil sie im rechten Augenblick an meiner Seite standen: {#n:Begegnung|Begegnungen} insgesamt.",
                "Dungeons und lange Wege machen aus Fremden Freunde. Mein Gefährtenbuch zählt {#n:Namen|Namen}.",
                "Keine Saga wird von einer einzigen Stimme erzählt. Ich bewahre hier {#n:Stimme|Stimmen}, die mich begleiteten.",
                "Ich bewahre sie wie eine Lampe: {#n:Weggefährte|Weggefährten}, jedes Gesicht ein kleines Licht.",
                "Gemeinschaft war der größte Schatz des Weges. Ich erinnere mich an {#n:Weggefährten|Weggefährten}.",
            },
            companyNames = {
                "Unter ihnen erinnere ich mich besonders an {names}.",
                "Am häufigsten denke ich an {names}.",
                "Führt der Weg mich je wieder zu {names}, geht das Bier auf mich.",
                "Diese Namen leuchten am hellsten weiter: {names}.",
                "Es sei festgehalten, dass ich mit {names} unterwegs war.",
                "An {names}: Danke für die Gesellschaft.",
                "Mit ihnen würde ich jederzeit erneut aufbrechen: {names}.",
                "In Gedanken hebe ich einen Becher auf {names}.",
            },
            marks = {
                "Der Weg verlangte auch Taten, die ein Siegel verdienen. Ich erreichte {#n:Ziel|Ziele} und gewann {#points:Punkt|Punkte}. Der errungene Titel lautet „{title}“.",
                "Erfüllte Ziele brachten mir {#points:Punkt|Punkte} Ansehen, bei insgesamt {#n:Ziel|Zielen}. Damit erhielt ich den Titel „{title}“.",
                "Hier ein Siegel, dort ein Siegel: {#n:erreichtes Ziel|erreichte Ziele}, {#points:Punkt|Punkte} und der Titel „{title}“.",
                "Ansehen ist ein Verzeichnis, und ich führe meines. Erreichte Ziele: {n}. Punkte: {points}. Mein Titel: „{title}“.",
                "Nicht alles Wichtige lässt sich messen, doch manches schon. Erreichte Ziele: {n}; Punkte: {points}; mein Titel: „{title}“.",
                "„{title}“: So nennt man mich nach {#points:Punkt|Punkten} Ansehen aus {#n:erreichtem Ziel|erreichten Zielen}.",
                "Die Siegel des Buchs bewahren meine Ziele: {n} erreicht, {#points:Punkt|Punkte} wert, und der Titel lautet „{title}“.",
                "Kleine Ziele, größere und manche, die Geduld verlangten: {#n:erreichtes Ziel|erreichte Ziele}, {#points:Punkt|Punkte} und der Name „{title}“.",
            },
            epilogue = {
                "Die Geschichte endet nicht; sie ruht nur am Ende dieser Seite. Ich stehe auf Stufe {level}, mit {#pages:geschriebener Seite|geschriebenen Seiten}. Vor {name} liegt weiter ein offener Weg.",
                "Hier schließe ich das Buch fürs Erste. Stufe {level}, {pages} Seiten im Tagebuch. Der Rest ist Weg, und dieser Weg ist lang.",
                "Wäre dies die letzte Seite, könnte ich zufrieden sein: {#pages:bewahrte Seite|bewahrte Seiten}, Stufe {level} und ein Name, den ich selbst schrieb. Doch der Weg geht weiter.",
                "Saga nennen sie es. Ich nenne es den bisherigen Weg: Stufe {level}, {#pages:bewahrte Seite|bewahrte Seiten}. Das nächste Kapitel wartet draußen auf {name}.",
                "Wer dies liest, soll wissen: {name} war hier, erreichte Stufe {level} und bewahrte {#pages:Seite|Seiten} als Zeugnis. Die Geschichte geht weiter.",
                "Auf {#pages:Seite|Seiten} ist die Tinte trocken, doch der Weg bleibt offen. Stufe {level} bezeichnet nur meinen heutigen Stand.",
                "Was ist eine Saga anderes als ein erinnerter Weg? Meiner zählt bisher Stufe {level} und {#pages:bewahrte Seite|bewahrte Seiten}. Der Rest ist ungeschrieben.",
                "Schließe das Buch behutsam und lass die Feder in der Nähe. {name}, Stufe {level}, hat noch mehr zu erzählen. Bisher zählt das Buch {pages} Seiten.",
            },
            epilogueTop = {
                "Stufe {level}. Der Gipfel der Welt, an dem eine Saga enden könnte. Sie tut es nicht: {name} bewahrt {#pages:Seite|Seiten}, und der Weg kennt weitere Wendungen.",
                "Ich erreichte den Gipfel. Jede geschriebene Seite war diesen Blick wert. Mein Buch zählt {#pages:Seite|Seiten}. Nun suche ich den Horizont, denn es gibt immer einen weiteren.",
                "Vom Dach der Welt blickt {name} zurück auf den Weg: {#pages:bewahrte Seite|bewahrte Seiten}, jede ein Schritt.",
                "Hier endet der Aufstieg und beginnt die Legende. {#pages:geschriebene Seite|geschriebene Seiten}. Der Titel: „{title}“.",
                "Man sagte, der Weg habe einen Gipfel. Das stimmte, und ich stand darauf. Unterwegs sammelten sich {pages} Seiten.",
                "Oben wird eines klar: Es ging nie um die Stufe, sondern um den Weg. In diesem Buch ist er {#pages:Seite|Seiten} lang und weiterhin offen.",
                "{level} Stufen und {#pages:Seite|Seiten}, die mich ehrlich hielten. Ich, {name}, mit dem Titel „{title}“, schließe dieses Buch nur, um ein neues zu öffnen.",
                "Das letzte Kapitel einer Saga verspricht das nächste. Ich habe {#pages:Seite|Seiten} bewahrt und auch dieses Versprechen gehalten.",
            },
        },
    },
    enUS = {
        TAB = "Saga", LISTEN = "Listen", STOP = "Stop", EMPTY = "The saga begins with the first page.", AND = " and ", DATE = "%m/%d/%Y",
        TITLES = {
            prologue = "Prologue", road = "The Road", stories = "Errands and Oaths", war = "Thrones Toppled",
            falls = "The Falls", company = "Company", marks = "Seals and Renown", epilogue = "Epilogue",
        },
        POOLS = {
            prologue = {
                "My name is {name}. I am {a} {race} {class}, and the first page of this diary was written on {date}, in {place}, with no notion of where the road would lead.",
                "On {date}, in {place}, I first set quill to paper. {name} the {race} {class}: a name that meant little then, and means more with every page.",
                "Every saga starts small. Mine begins on a page written in {place}, on {date}, by {a} {race} {class} named {name}, who decided that the road deserved to be remembered.",
                "I did not set out to become a tale. I only began to write, on {date}, in {place}, {a} {race} {class}, and the tale simply followed the quill.",
                "They will say the story begins where the diary does. It does: {place}, {date}, with {a} {class} who had yet to learn what the road would ask.",
                "Let it be written: on {date}, in {place}, {name} opened this book. {A} {race} {class}, with a satchel, a name, and a long road ahead.",
                "The first page is dated {date}, and it was written in {place}. I was only {a} {race} {class} then, and I am still, but now I have a story to prove it.",
                "Before the legend, the first page: {place}, {date}, {a} {race} {class} called {name}. Small things, true things, the kind every saga is built on.",
            },
            birth = {
                "My name is {name}, {a} {race} {class}. I was born in {home}, in {land}, and everything I have done since began there.",
                "I came into the world in {home}, in {land}. A small place for a story that has grown larger with every page.",
                "Every people has its beginning, and mine was {home}, in {land}. The road leads away from it, but it never quite forgets the way back.",
                "{name}, {a} {race} {class}, born in {home}, in {land}. Little more was known of me then than the name of that place.",
                "Let it be told where it began: {home}, in {land}, among my own, with a name, a satchel, and a long road to learn.",
                "They say a saga should start where its hero was born, and mine starts in {home}, in {land}, where {a} {race} named {name} first looked at the sky.",
                "Before the roads, before the quests, there was {home}, in {land}: the place where I, {name}, {a} {race} {class}, took my first steps.",
                "I was born in {home}, in {land}. Whatever the road makes of me, that is where I come from.",
            },
            firstPage = {
                "The first page of this diary was written on {date}, in {place}.",
                "I began to write on {date}, in {place}, and I have not stopped since.",
                "This diary opens on {date}, in {place}, with a first page.",
                "The quill first touched the paper on {date}, in {place}.",
                "It was on {date}, in {place}, that I decided the road deserved a book.",
                "The record of these pages starts on {date}, in {place}.",
                "On {date}, in {place}, the first line of this book was written.",
                "From {date}, in {place}, the road has been kept on paper.",
            },
            road = {
                "Level by level the road taught me its lessons. I stand at level {level} now, and it was in {place} that I last climbed.",
                "Level {level} is where this page finds me, and {place} is where I last grew. {#days:day|days} of road lie behind me.",
                "I have not hurried, and I have not stopped. Level {level}, with {place} behind me and {#days:day|days} on the road.",
                "The road does not measure a traveler in years but in steps, and mine have brought me to level {level}. The last of them was taken in {place}.",
                "Every level was a door, and {place} was the last one I opened. Level {level} waits on the other side.",
                "If you ask how far I have come: level {level}, and the last stretch was in {place}. If you ask for how long: {#days:day|days}, by these pages.",
                "I measure the road in levels, and today the measure reads {level}. It last rose in {place}; the day count behind it is {days}.",
                "Strong legs, light pack, level {level}. {place} marks the last time I felt myself grow, and the first page is {#days:day|days} old.",
            },
            stories = {
                "Quests were the pages of my days: errands, oaths, small promises kept. I saw {#n:quest|quests} through to their end.",
                "Every quest is a promise, and I have tried to keep them all: {#n:promise|promises} kept so far.",
                "Some tasks were small, some became tales worth telling. Together they are {#n:quest|quests}, and I would not trade one.",
                "I never refused a stranger who needed a hand, and the log proves it: {#n:quest|quests} seen through, from the first errand to the latest.",
                "A road is made of errands. Mine, finished and signed, are {#n:quest|quests}, and each left its mark on the way I walk.",
                "Ask the villages what I did for them and they will tell you of errands. I can tell you the number: {n}.",
                "The quest log is a book of its own, and it holds {#n:closed entry|closed entries}. I carry them all, lightly.",
                "What is a hero but someone who answers when called? I have answered {#n:time|times}, and the calling has not stopped.",
            },
            war = {
                "Some foes do not fall to a sword alone. They fall to patience, to friends, to the third try. I brought down {#n:great one|great ones}.",
                "I have stood in halls where the walls remember every blow, and left {#n:boss|bosses} fallen behind me.",
                "A boss is a question the dungeon asks, and each time I answered with steel and company. I have answered {#n:time|times}.",
                "They guarded their thrones with everything they had, and it was not enough. I have seen {#n:throne|thrones} emptied.",
                "The war-horns of the deep places sound for me now. Bosses defeated: {n}.",
                "I came to the depths to be tested, and I was. Among my foes, {#n:champion lies|champions lie} still because of me.",
                "Blood, noise, and then the silence after the fall of the great one. I have heard that silence {#n:time|times}.",
                "No song of mine is without a clash of arms. {#n:great adversary|great adversaries} ended in it.",
            },
            warHard = {
                "{boss} did not yield easily. I fell before it, and rose, and the victory cost me {#tries:fall|falls}.",
                "Of all the great ones, {boss} cost me the most: {#tries:fall|falls} before it finally lay still.",
                "{boss} taught me humility first and victory after, at the price of {#tries:fall|falls}.",
                "I remember {boss} best, because I lost to it before I won: {#tries:lost attempt|lost attempts}.",
                "Victory over {boss} was sweeter for the road it took, a road of {#tries:fall|falls}.",
                "Some wins are clean. The one over {boss} was not, and I would not have it otherwise: {#tries:fall|falls} came first.",
                "They will tell of {boss} as the one that nearly beat me. {#tries:fall|falls} before the win.",
                "{boss} stood between me and the next chapter, and charged a toll of {#tries:fall|falls}. I paid, and passed.",
            },
            falls = {
                "I have fallen, and I will not pretend otherwise: {#n:fall|falls} in all.",
                "A hero is measured by the rising as much as by the glory. I have risen after {#n:fall|falls}.",
                "Death has been a stranger to no one on this road. I met it {#n:time|times}.",
                "I fell {#n:time|times} along the road. The falls are behind me; their lessons remain.",
                "Not every page is a triumph. Some are the quiet after a fall: {#n:page|pages} of them.",
                "I got up every time, after {#n:fall|falls} in all.",
                "Every fall left a lesson: {#n:lesson|lessons} learned the hard way.",
                "I have lain on the ground more often than I like to admit: {#n:fall|falls}, and every one earned.",
            },
            fallsPlace = {
                "It was in {place} that I fell most.",
                "{place} was the harshest teacher.",
                "In {place}, death called the loudest.",
                "The land that asked the most of me was {place}.",
                "I know the ground of {place} better than most, from lying on it.",
                "{place} took more from me than any other land.",
                "If I fall again, I would rather it not be in {place}.",
                "Ask me where it hurt most and I will say {place}.",
            },
            company = {
                "I did not walk alone. I have chosen to remember {#n:face|faces} along the road.",
                "A road is lighter with company. I carry {#n:companion|companions} in memory.",
                "Names matter more than gold, and my diary keeps {#n:name|names} of those who walked beside me.",
                "Some strangers stay in the memory because they stood beside me when it mattered: {#n:stranger|strangers} in all.",
                "Dungeons and long roads make friends of strangers. My book of companions holds {#n:name|names}.",
                "No saga is told by one voice alone. {#n:voice|voices} walked with me and are remembered here.",
                "I keep them as one keeps a lamp: {#n:companion|companions} of the road, each a small light.",
                "Fellowship was the best treasure of the road, and I remember {#n:companion|companions}.",
            },
            companyNames = {
                "Among them, I remember best: {names}.",
                "I think most often of {names}.",
                "If the road ever takes me back to {names}, the ale is on me.",
                "The names that stay brightest: {names}.",
                "Let it be written that I walked with {names}.",
                "To {names}: thank you for the company.",
                "Of all of them, those I would walk with again: {names}.",
                "I raise a cup, in memory, to {names}.",
            },
            marks = {
                "The road also asked for deeds worth a seal. I reached {#n:goal|goals}, worth {#points:point|points}, and the title they earned me is {title}.",
                "I have gathered {#points:point|points} of renown in goals reached, {n} in all, and with them the title of {title}.",
                "A seal here, a seal there: {#n:goal|goals} reached, {#points:point|points} won, and the title they bring is {title}.",
                "Renown is a ledger, and I keep mine. Goals reached: {n}. Points: {points}. They call me {title}.",
                "Not everything that matters can be measured, but some of it can. Goals reached: {n}; points: {points}; my title, {title}.",
                "{title}: that is what {#points:point|points} of renown, won in {#n:goal|goals}, have made of me.",
                "The seals of the book hold my goals: reached, {n}; worth, {#points:point|points}; and the title, {title}.",
                "Small goals, larger ones, a few that took patience: {#n:goal|goals} reached, {#points:point|points} won, and the name {title} to wear.",
            },
            epilogue = {
                "The story is not over, only paused where this page ends. I stand at level {level}, with {#pages:page|pages} written, and the road still opens ahead of {name}.",
                "Here I close the book for now. Level {level}, and the diary count stands at {pages}. The rest is road, and the road is long.",
                "If this were the last page, I would be content: {#pages:page|pages} kept, level {level} reached, and a name that was mine to write. But there is more road.",
                "Saga, they call it. I call it the road so far: level {level}, {#pages:page|pages} kept. The next chapter waits for {name} outside the door.",
                "Let whoever reads this know that {name} was here, reached level {level}, and kept {#pages:page|pages} to prove it. The story goes on.",
                "The ink is dry on {#pages:page|pages}, and the road is not. Level {level} is only where I stand today.",
                "What is a saga but a road remembered? Mine, so far: level {level}, {#pages:page|pages} kept, and the rest still unwritten.",
                "Close the book gently, and leave the quill nearby. {name}, level {level}, has more to tell. The page tally so far: {pages}.",
            },
            epilogueTop = {
                "Level {level}. The top of the world, and the page where a saga might rightly end. It will not: {name} has {#pages:page|pages} kept, and the road still has its turns.",
                "I reached the summit, and the view was worth every one of {#pages:page|pages} written on the way. Now I look at the horizon, because there is always one more.",
                "From the top of the world, {name} looks back along the road: {#pages:page|pages} kept, and every one a step.",
                "This is the end of the climb and the beginning of the legend. {#pages:page|pages} written. The title: {title}.",
                "They said the road had a top. They were right, and I stood on it. The page count on the way: {pages}.",
                "At the top, one thing is clear: the story was never the level, it was the road. In this book the road runs {#pages:page|pages} long, and it is still open.",
                "{level} levels, and the diary kept me honest across {#pages:page|pages}. {name}, {title}, closes the book only to open another.",
                "A saga's last chapter is the promise of the next. I have kept {#pages:page|pages}, and I have kept the promise too.",
            },
        },
    }, esES = {
            TAB = "Saga",
            LISTEN = "Escuchar",
            STOP = "Detener",
            EMPTY = "La saga comienza con la primera página.",
            AND = " y ",
            DATE = "%d/%m/%Y",
            TITLES = {
                prologue = "Prólogo",
                road = "El camino",
                stories = "Encargos y promesas",
                war = "Tronos derribados",
                falls = "Las caídas",
                company = "Compañía",
                marks = "Marcas y renombre",
                epilogue = "Epílogo",
            },
            POOLS = {
                prologue = {
                    "Me llamo {name}. Soy {a} {race}, {class} por vocación. Abrí este diario el {date}, en {place}, sin saber cuánto del camino acabaría viviendo entre sus hojas.",
                    "El {date}, en {place}, decidí no dejar que los días se perdieran sin recuerdo. Mi nombre es {name}; el resto de esta historia se ha ido escribiendo después.",
                    "Mi primera página nació en {place}, el {date}. Era {a} {race} con un nombre, {name}, y la voluntad de llevar mi oficio de {class} más allá del hogar.",
                    "No salí a buscar una leyenda. El {date} me encontró en {place}, con una pluma y una curiosidad que todavía me acompaña.",
                    "El comienzo tiene un lugar y una fecha: {place}, {date}. Yo tenía un equipaje pequeño y un mundo al que todavía debía aprender a mirar.",
                    "Abrí el libro en {place}, el {date}, y escribí mi nombre: {name}. Era una manera de prometer que prestaría atención a lo que viniera.",
                    "Antes de las historias hubo una página en blanco, en {place}, el {date}. La llené con mi voz y seguí andando para descubrir qué faltaba por contar.",
                    "Hoy puedo volver al {date}, en {place}, sin mover los pies. Allí empieza el relato de {name}, {a} {race} que aprendió a llevar su memoria entre páginas.",
                },
                birth = {
                    "Me llamo {name}. Nací en {home}, en {land}, y llevo algo de aquel lugar en todo lo que hago.",
                    "Mi historia viene de {home}, en {land}. Antes de que hubiera diarios y caminos, hubo un hogar que me enseñó mis primeros pasos.",
                    "Aprendí a mirar el mundo desde {home}, en {land}. Las distancias han crecido desde entonces, pero aquel comienzo conserva su lugar.",
                    "Soy {a} {race}, {class} por el camino que elegí. Mi nombre es {name} y mis raíces están en {home}, en {land}.",
                    "Quiero guardar el lugar de donde vengo: {home}, en {land}. Allí empezó lo que después aprendería a contar con esta pluma.",
                    "Antes de seguir rutas ajenas, conocí las de {home}, en {land}. Mi historia no ha olvidado cómo volver hasta ellas.",
                    "El primer paisaje que me pertenece está en {home}, en {land}. Desde allí he ido aprendiendo a reconocer los demás.",
                    "Vengo de {home}, en {land}. El camino puede cambiar muchas cosas de mí, pero no necesita borrar esa certeza.",
                },
                firstPage = {
                    "La primera página está fechada el {date}, en {place}.",
                    "Empecé a escribir el {date}, en {place}, para cuidar de lo que la memoria pudiera perder.",
                    "Este libro se abrió por primera vez el {date}, en {place}.",
                    "La pluma encontró el papel el {date}, en {place}.",
                    "El {date}, en {place}, dejé el primer recuerdo entre estas hojas.",
                    "Mi diario comenzó en {place}, el {date}, con unas palabras que todavía reconozco.",
                    "Guardo el {date} como el día en que empecé este relato en {place}.",
                    "Hay un primer rastro de tinta del {date}, en {place}. Todo lo demás vino caminando.",
                },
                road = {
                    "He alcanzado el nivel {level} después de {#days:día|días} de camino. El último paso de ese aprendizaje quedó en {place}.",
                    "El camino me llevó hasta el nivel {level}, y {place} guarda el recuerdo del último avance.",
                    "Ya estoy en el nivel {level}. Al mirar {place}, recuerdo el tramo que me trajo hasta aquí.",
                    "Cada nivel tuvo su pequeña lección. La más reciente, en {place}, me dejó en el nivel {level}.",
                    "La distancia también puede medirse en lo aprendido: nivel {level}, con el último recuerdo en {place}.",
                    "Anoté el nivel {level} en {place}, después de {#days:día|días} de jornadas que no siempre parecían llevar tan lejos.",
                    "Hoy mi nivel es {level}. Llegué a él en {place}, con el equipaje de lo vivido pesando más que las dudas del comienzo.",
                    "Alcancé el nivel {level} y recordé {place}, donde sentí la última señal de ese cambio. Llevo {#days:día|días} guardados en el libro.",
                },
                stories = {
                    "He completado {#n:misión|misiones}. Detrás de la cifra hay encargos pequeños, promesas grandes y personas que aguardaban una respuesta.",
                    "La cuenta del libro reúne {#n:misión terminada|misiones terminadas}. Mi memoria las recuerda como caminos que pude llevar hasta el final.",
                    "Respondí a quienes me pidieron ayuda y llegué a {#n:promesa cumplida|promesas cumplidas}. Ninguna parecía una vida entera cuando la acepté.",
                    "He dejado {#n:encargo resuelto|encargos resueltos} detrás de mis pasos. Algunos llenaron una tarde; otros siguen ocupando más espacio en mis recuerdos.",
                    "El registro guarda {#n:misión|misiones}, pero lo que siento al leerlo son voces, lugares y pequeñas esperas que pude aliviar.",
                    "Llevé {#n:petición|peticiones} hasta su desenlace. El camino estaba hecho de ellas mucho antes de que aprendiera a contarlas.",
                    "Puedo escribir {#n:historia terminada|historias terminadas} gracias a las misiones que acepté. Las recuerdo por lo que me hicieron aprender.",
                    "Anoté {#n:respuesta dada|respuestas dadas} a quienes necesitaban ayuda. La cifra es breve; el camino que contiene no lo fue.",
                },
                war = {
                    "He visto caer a {#n:gran enemigo|grandes enemigos}. Cada encuentro me pidió fuerza, atención y, muchas veces, confiar en quienes estaban conmigo.",
                    "Dejé {#n:jefe derrotado|jefes derrotados} en el relato de mis descensos. El silencio posterior a la lucha sigue siendo fácil de recordar.",
                    "He vaciado {#n:trono|tronos} que parecían sostenerse sobre el miedo. No todas aquellas victorias llegaron al primer intento.",
                    "La cuenta recuerda {#n:victoria sobre un jefe|victorias sobre jefes}. Yo recuerdo el pulso, el cansancio y las voces que no se apartaron de mí.",
                    "Pude superar a {#n:gran adversario|grandes adversarios}. Sus nombres pesan de manera distinta a cualquier recompensa.",
                    "En las profundidades encontré pruebas que terminaron con {#n:jefe vencido|jefes vencidos}. Cada una tuvo su propio precio.",
                    "He ganado {#n:encuentro contra un jefe|encuentros contra jefes}, y sé que la victoria no borra lo que hubo que aprender antes.",
                    "El camino de combate dejó {#n:gran amenaza menos|grandes amenazas menos}. Guardé sus nombres para no olvidar lo que exigieron.",
                },
                warHard = {
                    "{boss} me hizo caer {#tries:vez|veces} antes de que pudiera vencer. Por eso su nombre permanece tan cerca.",
                    "La victoria sobre {boss} llegó después de {#tries:caída|caídas}. No quiero que el relato esconda esa parte.",
                    "Recuerdo a {boss} por {#tries:intento perdido|intentos perdidos} y por la decisión de regresar una vez más.",
                    "El encuentro con {boss} me cobró {#tries:caída|caídas}. Pagarlas no fue lo mismo que resignarme a perder.",
                    "Hubo {#tries:derrota|derrotas} en mi camino hacia {boss}. La última página, por fin, tuvo otro desenlace.",
                    "Frente a {boss} aprendí a levantarme después de {#tries:caída|caídas}. La victoria tuvo el peso de todas ellas.",
                    "Aún puedo contar {#tries:regreso después de caer|regresos después de caer} antes de vencer a {boss}. Cada uno fue una decisión.",
                    "{boss} casi consiguió que dejara el relato sin cerrar. Volví tras {#tries:caída|caídas} y escribí un final distinto.",
                },
                falls = {
                    "He caído {#n:vez|veces}. El libro no guarda solo aquello que me gustaría contar con orgullo.",
                    "Mis jornadas reúnen {#n:caída|caídas}. También reúnen las decisiones de volver a ponerme en pie.",
                    "Conozco {#n:derrota|derrotas} que no fueron el final de mi historia. Algunas todavía saben enseñarme.",
                    "Me he levantado después de {#n:caída|caídas}. No todas dejaron una marca visible.",
                    "La cuenta de mis tropiezos llega a {n}. Me importa recordar que seguí después.",
                    "Hay {#n:página de caídas|páginas de caídas} entre lo vivido. No las separo de las demás.",
                    "La muerte me ha salido al paso {#n:vez|veces}. Hasta ahora he encontrado razones para regresar.",
                    "Anoté {#n:caída|caídas} sin intentar hacerlas más pequeñas. Aprender también tiene esa forma.",
                },
                fallsPlace = {
                    "En {place} conocí más caídas que en cualquier otra tierra.",
                    "{place} fue el lugar que más tuvo que enseñarme a levantarme.",
                    "Mis pasos recuerdan con especial cuidado el suelo de {place}.",
                    "La tierra más dura de mi relato fue {place}.",
                    "En {place} perdí más veces el paso y tuve que encontrarlo de nuevo.",
                    "Hay un respeto difícil en mi manera de recordar {place}.",
                    "Si busco el lugar donde más me costó seguir, vuelvo a {place}.",
                    "La memoria de mis caídas tiene un nombre que se repite: {place}.",
                },
                company = {
                    "He elegido recordar a {#n:compañía del camino|compañías del camino}. Sus pasos forman parte de mi historia.",
                    "El libro conserva {#n:nombre|nombres} de quienes estuvieron a mi lado. El viaje fue más llevadero gracias a ellos.",
                    "No he recorrido todo a solas. Guardo {#n:rostro|rostros} entre los recuerdos que quiero conservar.",
                    "Compartí rutas con {#n:persona que aún recuerdo|personas que aún recuerdo}. Algunas llegaron como desconocidas y se quedaron en mi memoria.",
                    "Mis páginas guardan {#n:compañía|compañías}. Hay presencias que importan mucho más que la duración del encuentro.",
                    "He reunido {#n:recuerdo de compañía|recuerdos de compañía} sin tener que meterlos en ninguna bolsa.",
                    "El camino me dejó {#n:nombre compartido|nombres compartidos}. No son una cuenta de favores, sino de momentos vividos juntos.",
                    "Recuerdo a {#n:persona|personas} que siguieron una parte de la ruta conmigo. El libro tiene sitio para sus pasos.",
                },
                companyNames = {
                    "Pienso especialmente en {names} cuando vuelvo a esas jornadas.",
                    "Entre esos recuerdos siguen cerca {names}.",
                    "Quiero que estas páginas conserven los nombres de {names}.",
                    "Si el camino vuelve a reunirnos, buscaré a {names} para compartir algo junto al fuego.",
                    "De aquellas voces recuerdo con claridad las de {names}.",
                    "He reservado estas palabras para {names}, por lo que vivimos en compañía.",
                    "Me gustaría volver a compartir ruta con {names}.",
                    "Al recordar el viaje, levanto una copa por {names}.",
                },
                marks = {
                    "Alcancé {#n:meta|metas}, que reúnen {#points:punto|puntos} de renombre. El título que acompaña este tramo del camino es {title}.",
                    "Las marcas del libro cuentan {#n:meta cumplida|metas cumplidas} y {#points:punto|puntos}. Me recuerdan por qué llevo el nombre de {title}.",
                    "He llegado a {#n:objetivo|objetivos} de los que deja constancia el diario. Con {#points:punto|puntos}, mi título es {title}.",
                    "La constancia me dejó {#n:meta alcanzada|metas alcanzadas}. Sus {#points:punto|puntos} me acompañan bajo el título de {title}.",
                    "Puedo mirar {#n:marca cumplida|marcas cumplidas} y recordar el trabajo que hubo antes. Suman {#points:punto|puntos}; el nombre que llevo es {title}.",
                    "El diario guarda {#n:meta|metas}. Con ellas llegaron {#points:punto|puntos} y el título de {title}.",
                    "He ganado el título de {title} al recorrer el camino de {#n:meta|metas}, con {#points:punto|puntos} que no cuentan toda la historia.",
                    "Las metas alcanzadas son {n}; el renombre, {#points:punto|puntos}. Yo sigo intentando merecer el título de {title}.",
                },
                epilogue = {
                    "Hoy soy {name}, nivel {level}. El libro sigue abierto a todo lo que todavía no sé contar.",
                    "El camino me encuentra en el nivel {level}. Al cerrar estas hojas, sé que no he llegado al final de mi historia.",
                    "Guardo {pages} páginas y el aprendizaje que me llevó al nivel {level}. Mañana volveré a buscar palabras.",
                    "Sigo andando, con el nivel {level} y el nombre de {title}. La última página aún no tiene fecha.",
                    "Mi historia llega por ahora al nivel {level}. Lo que venga después tendrá que ganarse su lugar entre estas hojas.",
                    "El libro de {name} reúne {pages} páginas al llegar al nivel {level}. No quiero que el hábito de recordar termine aquí.",
                    "He alcanzado el nivel {level}, y todavía hay puertas ante las que no sé qué responder. Esa también es una razón para seguir.",
                    "Dejo descansar la pluma en el nivel {level}. La persona que abra mañana este libro traerá algo más que contar.",
                },
                epilogueTop = {
                    "Mis {pages} páginas no agotan el camino. Todavía puedo elegir qué historia escribir a continuación.",
                    "He guardado {pages} páginas y sigo encontrando detalles que no quisiera perder.",
                    "El libro contiene {pages} páginas de mi vida. Lo que falta no lo decidirá una cifra.",
                    "Con {pages} páginas a mi espalda, sigo sabiendo muy poco del último horizonte.",
                    "Hoy cierro un libro de {pages} páginas solo para poder abrirlo mañana.",
                    "La historia de {name} alcanza {pages} páginas. Aún hay espacio para lo que el camino quiera enseñarme.",
                    "He aprendido a llevar {pages} páginas de recuerdos sin dejar de mirar lo que tengo delante.",
                    "Entre estas {pages} páginas vive algo de quien he sido. Quien seré todavía puede tomar otro sendero.",
                },
            },
        },
    ptBR = {
        TAB = "Saga", LISTEN = "Ouvir", STOP = "Parar", EMPTY = "A saga começa com a primeira página.", AND = " e ", DATE = "%d/%m/%Y",
        TITLES = {
            prologue = "Prólogo", road = "A Estrada", stories = "Recados e Juramentos", war = "Tronos Derrubados",
            falls = "As Quedas", company = "Companhia", marks = "Selos e Renome", epilogue = "Epílogo",
        },
        POOLS = {
            prologue = {
                "Meu nome é {name}. Sou {g:um|uma} {race} {class}, e a primeira página deste diário foi escrita em {date}, em {place}, sem ideia de aonde a estrada me levaria.",
                "Em {date}, em {place}, pus a pena no papel pela primeira vez. {name}, {g:um|uma} {race} {class}: um nome que pouco dizia então e que diz mais a cada página.",
                "Toda saga começa pequena. A minha começa numa página escrita em {place}, em {date}, por {g:um|uma} {race} {class} chamad{g:o|a} {name}, que decidiu que a estrada merecia ser lembrada.",
                "Não parti para virar história. Só comecei a escrever, em {date}, em {place}, {g:um|uma} {race} {class}, e a história seguiu a pena.",
                "Dirão que a história começa onde o diário começa. Começa: {place}, {date}, com {g:um|uma} {class} que ainda não sabia o que a estrada iria pedir.",
                "Fique escrito: em {date}, em {place}, {name} abriu este livro. {g:Um|Uma} {race} {class}, com uma bolsa, um nome e uma longa estrada pela frente.",
                "A primeira página tem a data de {date} e foi escrita em {place}. Eu era só {g:um|uma} {race} {class} então, e ainda sou, mas agora tenho uma história para provar.",
                "Antes da lenda, a primeira página: {place}, {date}, {g:um|uma} {race} {class} chamad{g:o|a} {name}. Coisas pequenas, coisas verdadeiras, aquelas de que toda saga é feita.",
            },
            birth = {
                "Meu nome é {name}, {g:um|uma} {race} {class}. Nasci em {home}, em {land}, e tudo o que fiz desde então começou ali.",
                "Vim ao mundo em {home}, em {land}. Um lugar pequeno para uma história que cresceu a cada página.",
                "Todo povo tem um começo, e o meu foi {home}, em {land}. A estrada leva para longe dali, mas nunca se esquece do caminho de volta.",
                "{name}, {g:um|uma} {race} {class}, nascid{g:o|a} em {home}, em {land}. Pouco mais se sabia de mim, então, do que o nome daquele lugar.",
                "Meu nome é {name}. Foi em {home}, em {land}, que minha jornada começou. A estrada ainda era longa, e eu tinha muito a aprender.",
                "Dizem que uma saga deve começar onde nasceu o seu herói, e a minha começa em {home}, em {land}, onde {g:um|uma} {race} chamad{g:o|a} {name} olhou o céu pela primeira vez.",
                "Antes das estradas, antes das missões, havia {home}, em {land}: o lugar onde eu, {name}, {g:um|uma} {race} {class}, dei os primeiros passos.",
                "Nasci em {home}, em {land}. Seja o que a estrada fizer de mim, é de lá que venho.",
            },
            firstPage = {
                "A primeira página deste diário foi escrita em {date}, em {place}.",
                "Comecei a escrever em {date}, em {place}, e não parei mais.",
                "Este diário se abre em {date}, em {place}, com uma primeira página.",
                "A pena tocou o papel pela primeira vez em {date}, em {place}.",
                "Foi em {date}, em {place}, que decidi que a estrada merecia um livro.",
                "O registro destas páginas começa em {date}, em {place}.",
                "Em {date}, em {place}, foi escrita a primeira linha deste livro.",
                "Desde {date}, em {place}, a estrada é guardada no papel.",
            },
            road = {
                "A estrada me trouxe ao nível {level}. Foi em {place} que dei esse passo, levando comigo as lições dos anteriores.",
                "Cheguei ao nível {level}. Guardo na memória esse trecho por {place}, depois de {#days:dia|dias} de estrada.",
                "Sigo no meu passo. Estou no nível {level}, com {place} na lembrança e {#days:dia|dias} de estrada para contar.",
                "Cheguei ao nível {level} em {place}. A estrada ainda é longa, mas já não caminho como quem deu os primeiros passos.",
                "Cada avanço abriu um caminho. O mais recente me levou ao nível {level}, em {place}, e trouxe novas coisas para aprender.",
                "Se me perguntarem até onde cheguei, direi: nível {level}, em {place}. O restante está nestas páginas, um passo de cada vez.",
                "O nível {level} marca este trecho da jornada. Em {place}, percebi quanto havia aprendido desde o começo.",
                "Estou no nível {level}. Guardo {place} como lembrança do meu avanço mais recente; o que vem depois ainda está por descobrir.",
            },
            stories = {
                "Entre recados e juramentos, concluí {#n:missão|missões}. Cada tarefa deixou uma lembrança diferente no caminho.",
                "Cumpri {#n:missão|missões} até aqui. Foram recados, pedidos de ajuda e promessas que escolhi levar até o fim.",
                "Algumas tarefas foram pequenas; outras deram boas histórias. Concluí {#n:missão|missões}, e guardo um pouco de cada uma.",
                "Levei {#n:missão|missões} até o fim. Por trás de cada pedido havia alguém, um lugar e uma razão para seguir.",
                "Uma estrada também se faz de compromissos. Cumpri {#n:missão|missões}, e cada tarefa mudou um pouco o meu caminho.",
                "Se eu juntasse todos os pedidos que atendi, seriam {#n:missão|missões}. Prefiro lembrar o que cada uma deixou comigo.",
                "Meu diário guarda {#n:missão concluída|missões concluídas}. São histórias pequenas que, juntas, começam a contar a minha.",
                "Respondi a pedidos de ajuda e cumpri {#n:missão|missões}. Ainda há vozes me chamando mais adiante.",
            },
            war = {
                "Alguns inimigos não caem só pela espada. Caem pela paciência, pelos amigos, pela terceira tentativa. Derrubei {#n:grande adversário|grandes adversários}.",
                "Estive em salões onde as paredes guardam a memória de cada golpe, e deixei {#n:chefe caído|chefes caídos} atrás de mim.",
                "Um chefe é uma pergunta que a masmorra faz, e a cada vez respondi com aço e companhia. Respondi {#n:vez|vezes}.",
                "Guardaram os seus tronos com tudo o que tinham, e não bastou. Vi {#n:trono esvaziado|tronos esvaziados}.",
                "As trompas de guerra dos lugares fundos agora soam para mim. Chefes derrotados: {n}.",
                "Desci às profundezas para ser {g:posto|posta} à prova, e fui. Entre os meus inimigos, {#n:campeão jaz quieto|campeões jazem quietos} por minha causa.",
                "Sangue, ruído e depois o silêncio que vem após a queda do grande. Conheci esse silêncio {#n:vez|vezes}.",
                "Nenhuma canção minha existe sem o choque das armas. Enfrentei {#n:grande adversário|grandes adversários} para ter o que cantar.",
            },
            warHard = {
                "{boss} não cedeu com facilidade. Caí, voltei a me levantar, e a vitória me custou {#tries:queda|quedas}.",
                "Nenhuma luta me custou tanto quanto a de {boss}: {#tries:queda|quedas} antes que eu enfim vencesse.",
                "{boss} me ensinou primeiro a humildade e depois a vitória, ao preço de {#tries:queda|quedas}.",
                "Lembro-me de {boss} melhor que dos outros adversários, porque perdi antes de vencer: {#tries:tentativa perdida|tentativas perdidas}.",
                "A vitória sobre {boss} foi mais doce pelo caminho que custou, um caminho de {#tries:queda|quedas}.",
                "Algumas vitórias são limpas. A de {boss} não foi, e não a quereria de outro modo. Antes dela, {#tries:queda|quedas}.",
                "Contarão que quase perdi para {boss}. Antes da vitória, {#tries:queda|quedas}.",
                "{boss} se pôs entre mim e o capítulo seguinte, e cobrou um pedágio de {#tries:queda|quedas}. Paguei, e passei.",
            },
            falls = {
                "Caí {#n:vez|vezes} pelo caminho. Também guardo essas lembranças: fazem parte do que vivi.",
                "Minha jornada teve {#n:queda|quedas}. Há lições que só entendi quando precisei recomeçar.",
                "Encontrei a morte {#n:vez|vezes}. Não deixo essas passagens fora da minha história.",
                "Caí {#n:vez|vezes} pelo caminho. As quedas ficaram para trás; as lições vieram comigo.",
                "Nem toda lembrança é uma vitória. Guardo {#n:queda|quedas} entre as partes mais difíceis desta estrada.",
                "A estrada me viu cair {#n:vez|vezes}. Escrevo isso com a mesma honestidade com que conto as conquistas.",
                "Cada queda deixou uma lição. Foram {#n:lição aprendida|lições aprendidas} do jeito mais difícil.",
                "Conheci o chão em {#n:queda|quedas} que preferia ter evitado. Ainda assim, fazem parte deste caminho.",
            },
            fallsPlace = {
                "Foi em {place} que mais caí.",
                "Foi em {place} que aprendi minhas lições mais duras.",
                "Em {place}, a morte chamou mais alto.",
                "A terra que mais me exigiu: {place}.",
                "Conheço o chão de {place} melhor que a maioria, de tanto me deitar nele.",
                "Foi em {place} que a estrada mais me cobrou.",
                "Se eu cair de novo, preferiria que não fosse em {place}.",
                "Pergunte onde mais doeu e direi {place}.",
            },
            company = {
                "Não caminhei {g:sozinho|sozinha}. Escolhi lembrar {#n:rosto|rostos} ao longo da estrada.",
                "Uma estrada fica mais leve com companhia. Carrego na memória {#n:companheiro|companheiros}.",
                "Nomes valem mais que ouro, e o meu diário guarda {#n:nome|nomes} de quem caminhou ao meu lado.",
                "Alguns desconhecidos ficam na memória porque estiveram ao meu lado quando importava: {#n:desconhecido|desconhecidos} ao todo.",
                "Masmorras e longas estradas fazem amigos de desconhecidos. O meu livro de companheiros guarda {#n:nome|nomes}.",
                "Nenhuma saga é narrada por uma voz só. Comigo caminhou gente: {#n:pessoa lembrada|pessoas lembradas} aqui.",
                "Guardo-os como se guarda uma lamparina: {#n:companheiro|companheiros} da estrada, cada um uma pequena luz.",
                "A companhia foi o melhor tesouro da estrada, e guardo na memória {#n:companheiro|companheiros}.",
            },
            companyNames = {
                "Entre eles, lembro-me melhor de {names}.",
                "Penso mais vezes em {names}.",
                "Se a estrada um dia me levar de volta a {names}, a cerveja é por minha conta.",
                "Os nomes que ficam mais claros: {names}.",
                "Fique escrito que caminhei com {names}.",
                "A {names}: {g:obrigado|obrigada} pela companhia.",
                "De todos eles, aqueles com quem caminharia de novo: {names}.",
                "Ergo um copo em homenagem a {names}.",
            },
            marks = {
                "Cumpri {#n:feito|feitos} e conquistei {#points:ponto|pontos} de renome. O título de {title} guarda um pouco desse caminho.",
                "Cumpri {#n:feito|feitos} e somei {#points:ponto|pontos} de renome. Conquistei o título de {title}; ainda tenho muito pela frente.",
                "Cada selo tem uma história. Reuni {#n:feito cumprido|feitos cumpridos} e {#points:ponto|pontos} de renome, que me renderam o título de {title}.",
                "Hoje carrego o título de {title}. Ele veio de {#n:feito cumprido|feitos cumpridos} e {#points:ponto|pontos} de renome pelo caminho.",
                "O título de {title} acompanha minhas lembranças. Por trás dele estão {#n:feito cumprido|feitos cumpridos} e {#points:ponto|pontos} de renome.",
                "{title}: um título para lembrar {#n:feito cumprido|feitos cumpridos} e {#points:ponto|pontos} de renome. Cada selo me recorda uma parte da jornada.",
                "Os selos deste livro guardam {#n:feito cumprido|feitos cumpridos}. Somam {#points:ponto|pontos} de renome e o título de {title}.",
                "Alguns feitos pediram tempo; outros vieram pelo caminho. Cumpri {#n:feito|feitos}, reuni {#points:ponto|pontos} de renome e conquistei o título de {title}.",
            },
            epilogue = {
                "A história faz uma pausa nestas {#pages:página|páginas}. Deixo a pena por perto, porque ainda tenho muito a viver.",
                "Por ora, fecho o livro com {#pages:página guardada|páginas guardadas}. O restante da história ainda me espera na estrada.",
                "Nestas {#pages:página|páginas}, guardei o que consegui do caminho. Ainda há lugar para as lembranças que virão.",
                "Guardei {#pages:página|páginas} até aqui. Fecho o livro por um instante; a estrada continua à minha espera.",
                "Deixo {#pages:página|páginas} como lembrança de quem fui até aqui. Quando voltar a escrever, trarei um pouco mais da estrada.",
                "A tinta seca nestas {#pages:página|páginas}. Do lado de fora, a jornada continua, e eu ainda tenho o que contar.",
                "Minha história ocupa {#pages:página|páginas} por enquanto. O próximo capítulo começa quando eu voltar ao caminho.",
                "Fecho o livro com cuidado. Guardei {#pages:página|páginas}, e deixo a pena por perto para o que vier depois.",
            },
            epilogueTop = {
                "Cheguei ao cume e guardei {#pages:página|páginas} pelo caminho. Agora olho adiante: ainda há histórias para viver.",
                "Cheguei ao cume, e a vista valeu cada uma das {#pages:página escrita|páginas escritas} pelo caminho. Agora olho o horizonte, porque há sempre mais um.",
                "Do topo, olho para o caminho que ficou para trás. Guardei {#pages:página|páginas}, e cada uma me lembra um passo.",
                "Este é o fim da subida e o começo da lenda. {#pages:página escrita|páginas escritas}. O título: {title}.",
                "Diziam que a estrada tinha um topo. Tinham razão, e estive nele. A conta de páginas no caminho: {pages}.",
                "No topo, uma coisa fica clara: a história nunca foi o nível, foi a estrada. Neste livro ela tem {#pages:página|páginas} de comprimento, e continua aberta.",
                "Guardei {#pages:página|páginas} sem esconder as partes difíceis. Fecho este livro com o título de {title} e a vontade de continuar.",
                "O último capítulo de uma saga é a promessa do próximo. Guardei {#pages:página|páginas}, e guardei também a promessa.",
            },
        },
    },
    frFR = {
        TAB = "Saga", LISTEN = "Écouter", STOP = "Arrêter", EMPTY = "La saga commence avec la première page.", AND = " et ", DATE = "%d/%m/%Y",
        TITLES = {
            prologue = "Prologue", road = "La route", stories = "Courses et serments", war = "Trônes renversés",
            falls = "Les chutes", company = "Compagnie", marks = "Sceaux et renom", epilogue = "Épilogue",
        },
        POOLS = {
            prologue = {
                "Je m'appelle {name}. Je suis {g:un|une} {race} {class}, et la première page de ce journal a été écrite le {date}, à {place}, sans nulle idée de là où la route me mènerait.",
                "Le {date}, à {place}, j'ai posé la plume sur le papier pour la première fois. {name}, {g:un|une} {race} {class}\194\160: un nom qui disait peu alors, et qui en dit plus à chaque page.",
                "Toute saga commence petite. La mienne commence par une page écrite à {place}, le {date}, par {g:un|une} {race} {class} nommé{g:|e} {name}, qui a décidé que la route méritait d'être retenue.",
                "Je ne suis pas parti{g:|e} pour devenir une histoire. J'ai seulement commencé à écrire, le {date}, à {place}, {g:un|une} {race} {class}, et l'histoire a suivi la plume.",
                "On dira que l'histoire commence là où commence le journal. C'est vrai\194\160: {place}, le {date}, avec {g:un|une} {class} qui ignorait encore ce que la route allait lui demander.",
                "Qu'il soit écrit\194\160: le {date}, à {place}, {name} a ouvert ce livre. {g:Un|Une} {race} {class}, avec une besace, un nom et une longue route devant soi.",
                "La première page porte la date du {date} et fut écrite à {place}. Je n'étais alors qu'{g:un|une} {race} {class}, et je le suis encore, mais j'ai désormais une histoire pour le prouver.",
                "Avant la légende, la première page\194\160: {place}, le {date}, {g:un|une} {race} {class} nommé{g:|e} {name}. Des choses petites, des choses vraies, celles dont toute saga est faite.",
            },
            birth = {
                "Je m'appelle {name}, {g:un|une} {race} {class}. Je suis né{g:|e} à {home}, à {land}, et tout ce que j'ai fait depuis a commencé là.",
                "Je suis venu{g:|e} au monde à {home}, à {land}. Un petit lieu pour une histoire qui a grandi à chaque page.",
                "Chaque peuple a un commencement, et le mien fut {home}, à {land}. La route s'en éloigne, mais n'oublie jamais tout à fait le chemin du retour.",
                "{name}, {g:un|une} {race} {class}, né{g:|e} à {home}, à {land}. On ne savait alors de moi guère plus que le nom de ce lieu.",
                "Qu'on dise où tout a commencé\194\160: {home}, à {land}, parmi les miens, avec un nom, une besace et une longue route à apprendre.",
                "On dit qu'une saga doit commencer là où est né son héros, et la mienne commence à {home}, à {land}, où {g:un|une} {race} nommé{g:|e} {name} a levé les yeux vers le ciel pour la première fois.",
                "Avant les routes, avant les quêtes, il y avait {home}, à {land}\194\160: le lieu où moi, {name}, {g:un|une} {race} {class}, j'ai fait mes premiers pas.",
                "Je suis né{g:|e} à {home}, à {land}. Quoi que la route fasse de moi, c'est de là que je viens.",
            },
            firstPage = {
                "La première page de ce journal a été écrite le {date}, à {place}.",
                "J'ai commencé à écrire le {date}, à {place}, et je n'ai plus cessé.",
                "Ce journal s'ouvre le {date}, à {place}, par une première page.",
                "La plume a touché le papier pour la première fois le {date}, à {place}.",
                "C'est le {date}, à {place}, que j'ai décidé que la route méritait un livre.",
                "Le registre de ces pages commence le {date}, à {place}.",
                "Le {date}, à {place}, la première ligne de ce livre a été écrite.",
                "Depuis le {date}, à {place}, la route est gardée sur le papier.",
            },
            road = {
                "Niveau après niveau, la route m'a enseigné ses leçons. Je suis au niveau {level}, et c'est à {place} que j'ai grandi pour la dernière fois.",
                "Le niveau {level} est l'endroit où cette page me trouve, et le lieu où j'ai grandi pour la dernière fois s'appelle {place}. J'ai laissé derrière moi {#days:jour|jours} de route.",
                "Je n'ai pas pressé le pas et je ne me suis pas arrêté{g:|e}. Niveau {level}, {#days:jour|jours} de route, et pour dernier lieu\194\160: {place}.",
                "La route ne mesure pas un voyageur en années mais en pas, et les miens m'ont mené{g:|e} au niveau {level}. Le dernier fut fait à {place}.",
                "Chaque niveau fut une porte, et la dernière que j'ai ouverte porte un nom\194\160: {place}. Le niveau {level} attend de l'autre côté.",
                "Si l'on demande jusqu'où je suis venu{g:|e}\194\160: niveau {level}, et le dernier tronçon fut à {place}. Si l'on demande depuis quand\194\160: {#days:jour|jours}, d'après ces pages.",
                "Je mesure la route en niveaux, et aujourd'hui la mesure indique {level}. C'est à {place} qu'elle a monté la dernière fois\194\160; le compte des jours derrière elle est de {days}.",
                "Jambes solides, bagage léger, niveau {level}. La dernière fois où je me suis senti{g:|e} grandir porte un nom\194\160: {place}. La première page date de {#days:jour|jours}.",
            },
            stories = {
                "Les quêtes furent les pages de mes jours\194\160: courses, serments, petites promesses tenues. J'ai mené jusqu'au bout {#n:quête|quêtes}.",
                "Chaque quête est une promesse, et j'ai tenté de les tenir toutes\194\160: {#n:promesse tenue|promesses tenues} jusqu'ici.",
                "Certaines tâches furent petites, d'autres devinrent des récits dignes d'être narrés. Ensemble, {#n:quête|quêtes}, et je n'en échangerais aucune.",
                "Je n'ai jamais refusé un inconnu qui avait besoin d'un coup de main, et le journal le prouve\194\160: {#n:quête menée|quêtes menées} jusqu'au bout, de la première course à la plus récente.",
                "Une route est faite de courses. J'ai terminé et signé {#n:quête|quêtes}, et chacune a laissé sa marque sur mon pas.",
                "Demandez aux villages ce que j'ai fait pour eux, ils vous parleront de courses. Moi, je vous donne le chiffre\194\160: {n}.",
                "Le journal de quêtes est un livre à part, et il garde {#n:entrée close|entrées closes}. Je les porte toutes, légèrement.",
                "Qu'est-ce qu'un héros, sinon quelqu'un qui répond quand on l'appelle\194\160? J'ai répondu {#n:fois|fois}, et les appels n'ont pas cessé.",
            },
            war = {
                "Certains ennemis ne tombent pas par la seule épée. Ils tombent par la patience, par les amis, au troisième essai. J'ai abattu {#n:grand|grands}.",
                "J'ai tenu dans des salles dont les murs se souviennent de chaque coup, et laissé {#n:boss tombé|boss tombés} derrière moi.",
                "Un boss est une question que le donjon pose, et chaque fois j'ai répondu par l'acier et la compagnie. J'ai répondu {#n:fois|fois}.",
                "Ils gardaient leurs trônes de toutes leurs forces, et ce ne fut pas assez. J'ai vu {#n:trône vidé|trônes vidés}.",
                "Les cors de guerre des lieux profonds sonnent désormais pour moi. Boss vaincus\194\160: {n}.",
                "Je suis descendu{g:|e} aux profondeurs pour être mis{g:|e} à l'épreuve, et je l'ai été. Parmi mes ennemis, {#n:champion gît désormais immobile|champions gisent désormais immobiles}.",
                "Du sang, du bruit, puis le silence après la chute du grand. J'ai connu ce silence {#n:fois|fois}.",
                "Aucune de mes chansons ne vit sans le choc des armes. {#n:grand adversaire s'y est achevé|grands adversaires s'y sont achevés}.",
            },
            warHard = {
                "{boss} n'a pas cédé aisément. Je suis tombé{g:|e} devant lui, et je me suis relevé{g:|e}\194\160; la victoire m'a coûté {#tries:chute|chutes}.",
                "De tous les grands, {boss} fut celui qui m'a coûté le plus\194\160: {#tries:chute|chutes} avant qu'il ne repose enfin.",
                "{boss} m'a appris d'abord l'humilité, puis la victoire, au prix de {#tries:chute|chutes}.",
                "Je me souviens de {boss} mieux que des autres, car j'ai perdu avant de vaincre\194\160: {#tries:tentative perdue|tentatives perdues}.",
                "La victoire sur {boss} fut plus douce à cause du chemin parcouru, un chemin de {#tries:chute|chutes}.",
                "Certaines victoires sont nettes. Celle de {boss} ne le fut pas, et je ne la voudrais pas autrement. Avant elle, {#tries:chute|chutes}.",
                "On parlera de {boss} comme de celui qui a failli me vaincre. Avant la victoire, {#tries:chute|chutes}.",
                "{boss} s'est dressé entre moi et le chapitre suivant, et a exigé un péage de {#tries:chute|chutes}. J'ai payé, et je suis passé{g:|e}.",
            },
            falls = {
                "Je suis tombé{g:|e}, et je ne ferai pas semblant du contraire\194\160: {#n:chute|chutes} au total.",
                "On mesure un héros autant à son relèvement qu'à sa gloire. Je me suis relevé{g:|e} après {#n:chute|chutes}.",
                "La mort n'a été étrangère à personne sur cette route. Je l'ai croisée {#n:fois|fois}.",
                "Je suis tombé{g:|e} {#n:fois|fois} sur cette route. Les chutes sont derrière moi, leurs leçons restent.",
                "Toutes les pages ne sont pas des triomphes. Certaines sont le silence après une chute\194\160: {#n:page|pages} de cette sorte.",
                "Je me suis relevé{g:|e} chaque fois, après {#n:chute|chutes} au total.",
                "Chaque chute a laissé une leçon\194\160: {#n:leçon apprise|leçons apprises} à la dure.",
                "J'ai goûté le sol plus souvent que je ne l'avoue\194\160: {#n:chute|chutes}, et chacune bien méritée.",
            },
            fallsPlace = {
                "C'est à {place} que je suis le plus tombé{g:|e}.",
                "La maîtresse la plus dure porte un nom\194\160: {place}.",
                "À {place}, la mort a appelé le plus fort.",
                "La contrée qui m'a le plus demandé\194\160: {place}.",
                "Je connais le sol de {place} mieux que la plupart, à force d'y être couché{g:|e}.",
                "Aucune contrée ne m'a pris plus que celle-ci\194\160: {place}.",
                "Si je tombe encore, je préférerais que ce ne soit pas à {place}.",
                "Demandez-moi où cela a fait le plus mal, et je répondrai\194\160: {place}.",
            },
            company = {
                "Je n'ai pas marché seul{g:|e}. J'ai choisi de retenir {#n:visage|visages} le long de la route.",
                "Une route est plus légère en compagnie. Je porte en mémoire {#n:compagnon|compagnons}.",
                "Les noms valent plus que l'or, et mon journal garde {#n:nom|noms} de ceux qui ont marché à mes côtés.",
                "Certains inconnus restent en mémoire parce qu'ils étaient là quand cela importait\194\160: {#n:inconnu|inconnus} en tout.",
                "Les donjons et les longues routes font des amis d'inconnus. Mon livre de compagnons garde {#n:nom|noms}.",
                "Aucune saga n'est contée par une seule voix. Du monde a marché avec moi\194\160: {#n:personne retenue|personnes retenues} ici.",
                "Je les garde comme on garde une lampe\194\160: {#n:compagnon|compagnons} de route, chacun une petite lumière.",
                "La compagnie fut le meilleur trésor de la route, et je me souviens de {#n:compagnon|compagnons}.",
            },
            companyNames = {
                "Parmi eux, je me souviens surtout de\194\160: {names}.",
                "Je pense le plus souvent à {names}.",
                "Si la route me ramène un jour auprès de {names}, la bière est pour moi.",
                "Les noms qui restent les plus clairs\194\160: {names}.",
                "Qu'il soit écrit que j'ai marché avec {names}.",
                "À {names}\194\160: merci pour la compagnie.",
                "De tous, ceux avec qui je marcherais de nouveau\194\160: {names}.",
                "Je lève une coupe, en mémoire, à {names}.",
            },
            marks = {
                "La route a aussi demandé des exploits dignes d'un sceau. J'ai atteint {#n:objectif|objectifs}, qui valent {#points:point|points}, et le titre qu'ils m'ont valu est {title}.",
                "J'ai réuni {#points:point|points} de renom en objectifs atteints, {n} au total, et avec eux le titre de {title}.",
                "Un sceau ici, un autre là\194\160: {#n:objectif atteint|objectifs atteints}, {#points:point gagné|points gagnés}, et le titre qu'ils apportent est {title}.",
                "Le renom est un registre et je tiens le mien. Objectifs atteints\194\160: {n}. Points\194\160: {points}. On m'appelle {title}.",
                "Tout ce qui importe ne se mesure pas, mais une partie, si. Objectifs atteints\194\160: {n}\194\160; points\194\160: {points}\194\160; mon titre, {title}.",
                "{title}\194\160: voilà ce que {#points:point|points} de renom, gagnés en {#n:objectif|objectifs}, ont fait de moi.",
                "Les sceaux du livre gardent mes objectifs\194\160: atteints, {n}\194\160; valeur, {#points:point|points}\194\160; et le titre, {title}.",
                "Des objectifs petits, d'autres plus grands, quelques-uns qui ont demandé de la patience\194\160: {#n:objectif atteint|objectifs atteints}, {#points:point gagné|points gagnés}, et le nom {title} à porter.",
            },
            epilogue = {
                "L'histoire n'est pas finie, seulement en pause là où cette page s'achève. Je suis au niveau {level}, avec {#pages:page écrite|pages écrites}, et la route s'ouvre encore devant {name}.",
                "Ici je ferme le livre, pour l'heure. Niveau {level}, et le compte du journal s'élève à {pages}. Le reste est route, et la route est longue.",
                "Si c'était la dernière page, je serais content{g:|e}\194\160: {#pages:page gardée|pages gardées}, niveau {level} atteint et un nom qu'il m'a appartenu d'écrire. Mais il y a encore de la route.",
                "Saga, dit-on. Moi, je dis la route jusqu'ici\194\160: niveau {level}, {#pages:page gardée|pages gardées}. Le prochain chapitre attend {name} derrière la porte.",
                "Que celui qui lit ceci sache que {name} est passé{g:|e} par ici, a atteint le niveau {level} et gardé {#pages:page|pages} pour le prouver. L'histoire continue.",
                "L'encre a séché sur {#pages:page|pages}, et la route n'a pas séché. Le niveau {level} n'est que là où je me tiens aujourd'hui.",
                "Qu'est-ce qu'une saga, sinon une route retenue\194\160? La mienne, jusqu'ici\194\160: niveau {level}, {#pages:page gardée|pages gardées}, et le reste encore à écrire.",
                "Fermez le livre doucement et laissez la plume à portée. {name}, niveau {level}, a encore à conter. Le compte des pages jusqu'ici\194\160: {pages}.",
            },
            epilogueTop = {
                "Niveau {level}. Le sommet du monde, et la page où une saga pourrait finir à bon droit. Elle ne finira pas\194\160: {name} a {#pages:page gardée|pages gardées}, et la route a encore des détours.",
                "J'ai atteint le sommet, et la vue valait chacune des {#pages:page écrite|pages écrites} en chemin. Je regarde maintenant l'horizon, car il y en a toujours un autre.",
                "Du sommet du monde, {name} regarde en arrière le long de la route\194\160: {#pages:page gardée|pages gardées}, et chacune un pas.",
                "Voici la fin de la montée et le début de la légende. {#pages:page écrite|pages écrites}. Le titre\194\160: {title}.",
                "On disait que la route avait un sommet. On avait raison, et j'y suis monté{g:|e}. Le compte des pages en chemin\194\160: {pages}.",
                "Au sommet, une chose est claire\194\160: l'histoire n'a jamais été le niveau, c'était la route. Dans ce livre elle s'étend sur {#pages:page|pages}, et reste ouverte.",
                "{level} niveaux, et le journal m'a gardé{g:|e} honnête sur {#pages:page|pages}. {name}, {title}, ne ferme le livre que pour en ouvrir un autre.",
                "Le dernier chapitre d'une saga est la promesse du suivant. J'ai gardé {#pages:page|pages}, et j'ai gardé aussi la promesse.",
            },
        },
    },
}
TEXT.esMX = TEXT.esES
ns.SagaTexts = TEXT
local UI = TEXT[ns.LocaleKey()] or TEXT.enUS

local function Count(t)
    local n = 0
    for _ in pairs(t or {}) do n = n + 1 end
    return n
end

-- A number from the text of a name, steady between runs and between machines (Lua 5.1 arithmetic only).
local function Hash(s)
    local h = 7
    for i = 1, #s do h = (h * 31 + s:byte(i)) % 2147483629 end
    return h
end

-- The phrase of a pool for this diary: always the same one for the same diary and the same pool.
local function Pick(pool, name, seed)
    if not pool or #pool == 0 then return nil end
    return pool[Hash(name .. ":" .. tostring(seed)) % #pool + 1]
end

-- `marks`, when given, collects what the tab shows in another colour: places, bosses, titles, numbers and counted nouns.
local MARKED = { place = true, boss = true, home = true, land = true, title = true, n = true, points = true, level = true, tries = true }
local function Fill(phrase, vars, marks)
    -- a place of Portuguese with its article ("na Ilha Névoa Lazúli", "em Kalimdor")
    if ns.PlaceArticles then
        for _, key in ipairs({ "home", "land", "place", "boss" }) do   -- a foe too: "d'Edwin" in French, "the Prophet" in English
            if vars[key] then phrase = ns.PlaceArticles(phrase, tostring(vars[key]), "{" .. key .. "}") end
        end
    end
    -- {#n:one|many}: the number and its noun, in the singular for one ("1 quest") and the plural otherwise
    local counted = phrase:gsub("{#(%a+):([^|}]*)|([^}]*)}", function(key, one, many)
        local n = tonumber(vars[key])
        if not n then return "" end
        local out = tostring(n) .. " " .. (n == 1 and one or many)
        if marks then marks[#marks + 1] = out end
        return out
    end)
    local text = counted:gsub("{(%a+)}", function(key)
        local v = vars[key]
        if v == nil then return "" end
        if marks and MARKED[key] and tostring(v) ~= "" then marks[#marks + 1] = tostring(v) end
        return tostring(v)
    end)
    return ns.Gendered(text)
end

-- Where each race is born: the area of its starting valley and the one of its land (the game names them in the
-- language of the client). Races not listed are told without a birthplace.
local RACE_HOME = {
    Human = { 9, 12 }, Dwarf = { 132, 1 }, Gnome = { 132, 1 }, NightElf = { 188, 141 },
    Orc = { 363, 14 }, Troll = { 363, 14 }, Scourge = { 154, 85 }, Tauren = { 220, 215 },
}
local function AreaName(id)
    local ok, name = pcall(function() return C_Map and C_Map.GetAreaInfo and C_Map.GetAreaInfo(id) end)
    return (ok and type(name) == "string" and name ~= "") and name or nil
end

-- A map and the land that holds it (a zone and its continent), by the game's own names; nil, nil when either is missing.
local function MapName(id)
    local ok, home, land = pcall(function()
        local info = C_Map.GetMapInfo(id)
        if info and type(info.mapType) == "number" and info.mapType < 3 then return nil end   -- a continent or the world is no birthplace
        local up = info and info.parentMapID and info.parentMapID > 0 and C_Map.GetMapInfo(info.parentMapID)
        return info and info.name, up and up.name
    end)
    if not ok or type(home) ~= "string" or home == "" or type(land) ~= "string" or land == "" or home == land then return nil, nil end
    return home, land
end

-- What the diary knows, as plain values.
local function Gather(db)
    local v = { entries = db.entries or {} }
    local stats = db.stats or {}
    local counts = stats.counts or {}
    local exact = SkaldAPI.GameFacts and SkaldAPI.GameFacts() or {}
    local first = v.entries[1]
    v.seed = stats.first or (first and first.t) or 0
    v.first = first
    v.name = UnitName and UnitName("player") or "?"
    v.race = (UnitRace and UnitRace("player")) or ""
    v.class = (UnitClass and UnitClass("player")) or ""
    v.level = (UnitLevel and UnitLevel("player")) or 1
    local last = v.entries[#v.entries]
    v.days = (first and last) and (math.floor(((last.t or 0) - (first.t or 0)) / 86400) + 1) or 1
    v.place = first and first.zone or ""
    v.levelPlace = v.place
    for i = #v.entries, 1, -1 do
        local e = v.entries[i]
        if e.kind == "level" and e.zone and e.zone ~= "" then v.levelPlace = e.zone; break end
    end
    v.quests = math.max(counts.quest or 0, type(exact.quests) == "number" and exact.quests or 0)
    v.bosses = math.max(counts.boss or 0, type(exact.bosses) == "number" and exact.bosses or 0)
    v.deaths = math.max(counts.death or 0, type(exact.deaths) == "number" and exact.deaths or 0)
    -- the boss that cost the most falls
    local hardTries = 0
    for _, e in ipairs(v.entries) do
        if e.kind == "boss" and (e.tries or 0) > hardTries and type(e.arg) == "string" then
            hardTries, v.hardBoss = e.tries, e.arg
        end
    end
    v.hardTries = hardTries
    -- the land where I fell most
    local worst, worstN = nil, 0
    for zone, n in pairs(stats.deathZones or {}) do
        if type(n) == "number" and (n > worstN or (n == worstN and tostring(zone) < tostring(worst))) then worst, worstN = zone, n end
    end
    v.deathPlace = worst
    -- companions: the ones seen most recently first (a tie is broken by the name, so the order is steady)
    local people = {}
    for key, c in pairs(db.companions or {}) do
        people[#people + 1] = { key = key, last = type(c) == "table" and (c.last or c.seen) or 0 }
    end
    table.sort(people, function(a, b)
        if a.last ~= b.last then return a.last > b.last end
        return tostring(a.key) < tostring(b.key)
    end)
    v.companions = #people
    v.people = people
    v.goals = Count(db.goals)
    if ns.GoalScore then v.points = ns.GoalScore() end
    v.title = ns.GoalTitle and ns.GoalTitle(v.points or 0) or ""
    v.pages = #v.entries
    local okR, _, raceFile = pcall(UnitRace, "player")
    local areas = okR and RACE_HOME[raceFile]
    if areas then
        v.home, v.land = AreaName(areas[1]), AreaName(areas[2])
        if not (v.home and v.land) then v.home, v.land = nil, nil end
    elseif type(db.birthMap) == "number" then
        -- a race this file does not know (Forever's Skyborne): the map the diary saw it on at level 1, and the land above it
        v.home, v.land = MapName(db.birthMap)
    end
    return v
end

local function NameList(v, hide)
    local names = {}
    for i = 1, math.min(3, #v.people) do names[#names + 1] = ns.WhoShort(v.people[i].key) end
    if #names == 0 then return nil end
    if #names == 1 then return names[1] end
    return table.concat(names, ", ", 1, #names - 1) .. UI.AND .. names[#names]
end

-- The chapters of this diary: { key, title, text }, in order. A chapter with nothing to say is left out.
ns.BuildSaga = function()
    local db = SkaldCharDB
    if not db or not db.entries or #db.entries == 0 then return {} end
    local v = Gather(db)
    local pools = UI.POOLS
    local chapters = {}
    local function Add(key, parts)
        local texts, marks = {}, {}
        for _, p in ipairs(parts) do
            local phrase = Pick(pools[p[1]], p[1], v.seed)
            if phrase then texts[#texts + 1] = Fill(phrase, p[2], marks) end
        end
        if #texts > 0 then chapters[#chapters + 1] = { key = key, title = UI.TITLES[key], text = table.concat(texts, "\n\n"), marks = marks } end
    end
    local when = date(UI.DATE, v.seed > 0 and v.seed or time())
    -- "a Human" but "an Orc" (only English tells the article by the sound of the next word)
    local article = v.race:sub(1, 1):lower():match("[aeiou]") and "an" or "a"
    if ns.LocaleKey() == "esES" then article = ns.Gendered("{g:un|una}") end
    local base = { name = v.name, race = v.race, class = v.class, date = when, place = v.place, level = v.level,
        days = v.days, pages = v.pages, title = v.title, a = article, A = article:sub(1, 1):upper() .. article:sub(2) }
    local parts = {}
    if v.home then
        parts[1] = { "birth", { name = v.name, race = v.race, class = v.class, home = v.home, land = v.land, a = base.a, A = base.A } }
    else
        parts[1] = { "prologue", base }
    end
    -- the first page of the diary, when it was not written where the character was born (the other opening already says it)
    local here = tostring(v.place):lower()
    if v.home and v.place ~= "" and here ~= v.home:lower() and here ~= v.land:lower() then
        parts[#parts + 1] = { "firstPage", { date = when, place = v.place } }
    end
    Add("prologue", parts)
    Add("road", { { "road", { level = v.level, place = v.levelPlace, days = v.days } } })
    if v.quests > 0 then Add("stories", { { "stories", { n = v.quests } } }) end
    if v.bosses > 0 then
        local parts = { { "war", { n = v.bosses } } }
        if v.hardBoss then parts[#parts + 1] = { "warHard", { boss = v.hardBoss, tries = v.hardTries } } end
        Add("war", parts)
    end
    if v.deaths > 0 then
        local parts = { { "falls", { n = v.deaths } } }
        if v.deathPlace then parts[#parts + 1] = { "fallsPlace", { place = v.deathPlace } } end
        Add("falls", parts)
    end
    if v.companions > 0 then
        local parts = { { "company", { n = v.companions } } }
        local list = NameList(v)
        if list then parts[#parts + 1] = { "companyNames", { names = list } } end
        Add("company", parts)
    end
    if v.goals > 0 then Add("marks", { { "marks", { n = v.goals, points = v.points or 0, title = v.title } } }) end
    Add("epilogue", { { v.level >= (ns.MaxLevel and ns.MaxLevel() or 60) and "epilogueTop" or "epilogue", base } })
    return chapters
end

-- The UI measures chapters with the live fonts before pagination. Callers without a window use a cautious
-- estimate. Keep at most two chapters per page, with the Prologue and Epilogue on their own pages.
local PAGE_HEIGHT = 415          -- the room of a page (440) less a margin
local TITLE_HEIGHT, SLOT_GAP = 63, 44
-- Which chapters have an ink sketch (the camp takes the banner of the character's faction). The sketch has a column
-- of its own at the right of the text: the text never runs over it, and the chapter is at least as tall as it.
local SKETCH = { prologue = "camp", road = "walker", stories = "scroll", war = "war", falls = "falls", company = "company", marks = "seals" }
-- The Reader exports the same illustration as the in-game chapter, including its faction.
ns.SagaArt = function(key)
    if key == "epilogue" then return "ui_saga_epilogue" end
    local art = SKETCH[key]
    if art == "camp" then
        local ok, alliance = pcall(function() return UnitFactionGroup("player") == "Alliance" end)
        art = (ok and alliance) and "camp_alliance" or "camp_horde"
    end
    return art and ("ui_saga_" .. art) or nil
end
local ART_W, ART_H = 104, 104
local ART_SCALE = { stories = 0.82, falls = 0.9 }
local function ChapterHeight(c, size, width)
    local minimum = 0
    if SKETCH[c.key] then width = width - ART_W - 8; minimum = ART_H - 24 end
    local perLine = math.max(10, math.floor(width / (size * 0.42)))
    local lineHeight = size * 1.4 + 6
    local lines = 0
    for paragraph in (c.text .. "\n\n"):gmatch("(.-)\n\n") do
        lines = lines + math.max(1, math.ceil(#paragraph / perLine)) + 1
    end
    return TITLE_HEIGHT + math.max(minimum, (lines - 1) * lineHeight)
end
ns.SagaPages = function(chapters, size, width, measure)
    size = (type(size) == "number" and size > 0) and size or 16
    width = width or (SkaldAPI.CW or 342)
    local pages, page, used = {}, {}, 0
    for _, c in ipairs(chapters) do
        local h = measure and measure(c) or ChapterHeight(c, size, width)
        local needed = used + (#page > 0 and SLOT_GAP or 0) + h
        -- The opening and closing have their own page, with their larger illustrations.
        if #page > 0 and (needed > PAGE_HEIGHT or #page >= 2 or c.key == "epilogue" or page[1].key == "prologue") then
            pages[#pages + 1] = page
            page, used, needed = {}, 0, h
        end
        page[#page + 1] = c
        used = needed
    end
    if #page > 0 then pages[#pages + 1] = page end
    return pages
end

-- What the tab shows of a chapter: the names of places and bosses in the colour of old gold, and the first letter
-- of the chapter in wine (the text of the chapter itself stays plain: the Reader and the voice read that).
local function Decorate(text, markList)
    local marks, ranges = {}, {}
    for _, m in ipairs(markList or {}) do
        if m ~= "" then marks[m] = true end
    end
    for m in pairs(marks) do
        local scan = 1
        while true do
            local a, b = text:find(m, scan, true)
            if not a then break end
            -- a number counts only as a whole number: the 2 of "2 quests", not the 2 of 12
            local before, after = text:sub(a - 1, a - 1), text:sub(b + 1, b + 1)
            if m:find("^%d") and before:find("%d") or m:find("%d$") and after:find("%d") or (#m == 1 and not m:find("%d")) then
                scan = a + 1
            else
                ranges[#ranges + 1] = { a, b }
                scan = b + 1
            end
        end
    end
    table.sort(ranges, function(a, b) if a[1] ~= b[1] then return a[1] < b[1] end return a[2] > b[2] end)
    local out, from = {}, 1
    local ink = ns.IsDarkMode() and "|cffd6b365" or "|cff8a5a14"
    for _, span in ipairs(ranges) do
        if span[1] >= from then
            local shown = text:sub(span[1], span[2]):gsub("-", "‑")
            out[#out + 1] = text:sub(from, span[1] - 1) .. ink .. shown .. "|r"
            from = span[2] + 1
        end
    end
    out[#out + 1] = text:sub(from)
    return table.concat(out)
end

-- The first letter of a paragraph becomes a drop cap (two lines tall, in an ornamental face) when it is a letter.
local function CapOf(paragraph)
    local head = paragraph:match("^[%z\1-\127\194-\244][\128-\191]*")
    if head and (head:find("^%a") or #head > 1) then return head, paragraph:sub(#head + 1) end
    return nil, paragraph
end

local function TextHeight(fs, text, marks)
    fs:SetHeight(0)
    fs:SetText(Decorate(text, marks))
    local ok, h = pcall(fs.GetStringHeight, fs)
    return (ok and type(h) == "number") and h or 0
end

-- Measure and cut the same text: byte positions must not refer to the pre-normalized paragraph.
-- Keep highlighted expressions together and avoid leaving a single last word below the drop cap.
local function TextCut(fs, text, room, marks)
    if room <= 0 or text == "" then return "", text, false end
    local ends = {}
    for after in text:gmatch("%S+()") do ends[#ends + 1] = after - 1 end
    local function Prefix(k) return k > 0 and text:sub(1, ends[k]) or "" end
    local lo, hi = 0, #ends
    while lo < hi do
        local mid = math.ceil((lo + hi) / 2)
        if TextHeight(fs, Prefix(mid), marks) <= room + 0.5 then lo = mid else hi = mid - 1 end
    end
    local k = lo
    if #ends - k == 1 and k > 1 then k = k - 1 end
    while k > 0 do
        local cut, inside = ends[k], false
        for _, m in ipairs(marks or {}) do
            local a, b = text:find(m, 1, true)
            while a do
                if a <= cut and b > cut then inside = true end
                a, b = text:find(m, b + 1, true)
            end
        end
        if not inside then break end
        k = k - 1
    end
    local remaining = text:sub(k > 0 and ends[k] + 1 or 1)
    local whitespace = remaining:match("^%s*") or ""
    return Prefix(k), remaining:gsub("^%s+", ""), whitespace:find("\n", 1, true) ~= nil
end

-- Two lines beside the drop cap, then the remaining text beside the sketch. Once the sketch
-- ends, the body uses the whole page width. Nothing is split inside a highlighted expression.
local function Compose(slot, c, width, fullWidth, artHeight)
    local first, others = c.text:match("^(.-)\n\n(.*)$")
    if not first then first, others = c.text, "" end
    local cap, rest = CapOf(first)
    slot.cap:SetShown(cap ~= nil)
    slot.capShadow:SetShown(cap ~= nil)
    slot.lead:SetShown(cap ~= nil)
    slot.middle:Hide()
    -- The paragraph is told in up to three text boxes (beside the drop cap, beside the sketch, the full width). The
    -- height a box reports ends at its last line, without the spacing that follows a line, so the next box must add it
    -- back or the rhythm of the lines jumps where the boxes meet (seen in the game on 2026-12-05). A new paragraph
    -- between two boxes leaves one blank line, as "\n\n" does inside a box.
    local one = TextHeight(slot.body, "X")
    local step = TextHeight(slot.body, "X\nX") - one
    local lineGap = math.max(0, step - one)
    local paraGap = lineGap + step
    local leadH, gap, bodyText = 0, 0, c.text
    if cap then
        slot.cap:SetText(cap)
        slot.capShadow:SetText(cap)
        local okW, capWidth = pcall(slot.cap.GetStringWidth, slot.cap)
        -- the rest of the word follows the capital closely ("M eu" read as two words with a wider gap)
        local capW = math.max(22, (okW and type(capWidth) == "number" and capWidth or 24) + 2)
        slot.lead:SetWidth(math.max(20, width - capW))
        slot.lead:ClearAllPoints()
        slot.lead:SetPoint("TOPLEFT", slot.title, "BOTTOMLEFT", capW, -32)
        local twoLines = TextHeight(slot.lead, "X\nX")
        rest = rest:gsub("%s+", " "):gsub("^%s+", ""):gsub("%s+$", "")
        local lead, remainder = TextCut(slot.lead, rest, twoLines, c.marks)
        leadH = math.max(TextHeight(slot.lead, lead, c.marks), twoLines)
        slot.lead:SetHeight(leadH)
        bodyText = remainder
        if remainder ~= "" then gap = lineGap end
        if others ~= "" then
            bodyText = bodyText .. (remainder ~= "" and "\n\n" or "") .. others
            if remainder == "" then gap = paraGap end
        end
    end
    local used = leadH + gap
    if artHeight and artHeight > 0 then
        slot.middle:SetWidth(width)
        local beside, tail, paragraph = TextCut(slot.middle, bodyText, artHeight - used, c.marks)
        local middleH = beside == "" and 0 or TextHeight(slot.middle, beside, c.marks)
        slot.middle:ClearAllPoints()
        slot.middle:SetPoint("TOPLEFT", slot.title, "BOTTOMLEFT", 0, -(32 + used))
        slot.middle:SetHeight(math.max(1, middleH))
        if beside == "" then slot.middle:SetText("") end
        slot.middle:SetShown(beside ~= "")
        if tail ~= "" then
            -- the same paragraph goes on under the sketch: one line's spacing; a new one: a blank line
            used = math.max(artHeight, used + middleH + (paragraph and paraGap or lineGap))
        else
            used = math.max(artHeight, used + middleH)
        end
        bodyText = tail
    end
    slot.body:SetWidth(fullWidth or width)
    slot.body:ClearAllPoints()
    slot.body:SetPoint("TOPLEFT", slot.title, "BOTTOMLEFT", 0, -(32 + used))
    local bodyH = bodyText == "" and 0 or TextHeight(slot.body, bodyText, c.marks)
    if bodyText == "" then slot.body:SetText("") end
    slot.body:SetHeight(math.max(bodyH, 1))
    return used + bodyH
end

-- The tab: two pages at a time (several short chapters to a page); the corners turn the pages.
local function BuildSagaTab(panel)
    local CW, RX = SkaldAPI.CW, SkaldAPI.RIGHT_X
    local sides = {}
    for i, x in ipairs({ 0, RX }) do
        local side = { slots = {}, x = x }
        for n = 1, 3 do
            local slot = {}
            slot.title = panel:CreateFontString(nil, "OVERLAY", "SkaldHead2")
            slot.title:SetWidth(CW)
            slot.title:SetJustifyH("CENTER")
            ns.ThemeText(slot.title, SkaldAPI.C_HEAD[1], SkaldAPI.C_HEAD[2], SkaldAPI.C_HEAD[3])
            -- the flourish under the title (its picture has a clear margin: 422 of 512 across)
            slot.rule = panel:CreateTexture(nil, "ARTWORK")
            slot.rule:SetSize(130, 8)
            slot.rule:SetPoint("TOP", slot.title, "BOTTOM", 0, -19)
            slot.rule:SetTexture("Interface\\AddOns\\Skald\\Textures\\skald2\\rule")
            slot.rule:SetTexCoord(0, 160 / 256, 0, 14 / 16)
            ns.ThemeTint(slot.rule, "ornament")
            if n == 1 then
                slot.subtitle = panel:CreateFontString(nil, "OVERLAY", "SkaldItalic")
                slot.subtitle:SetPoint("TOP", slot.title, "BOTTOM", 0, -3)
                slot.subtitle:SetSize(CW, 14)
                slot.subtitle:SetJustifyH("CENTER")
                slot.subtitle:SetText((ns.LOCALES[ns.LocaleKey()] or ns.LOCALES.enUS).EDITORIAL.READ)
                ns.ThemeText(slot.subtitle, SkaldAPI.C_MUTED[1], SkaldAPI.C_MUTED[2], SkaldAPI.C_MUTED[3])
            end
            slot.capShadow = panel:CreateFontString(nil, "OVERLAY", "SkaldDrop")
            ns.ThemeText(slot.capShadow, 0.89, 0.69, 0.31, 1, { 0.10, 0.08, 0.05 })
            slot.capShadow:SetPoint("TOPLEFT", slot.title, "BOTTOMLEFT", 1, -34)
            slot.cap = panel:CreateFontString(nil, "OVERLAY", "SkaldDrop")
            ns.ThemeText(slot.cap, 0.43, 0.118, 0.102)
            slot.cap:SetPoint("TOPLEFT", slot.title, "BOTTOMLEFT", 0, -32)
            slot.lead = panel:CreateFontString(nil, "OVERLAY", "SkaldSaga")
            slot.lead:SetJustifyH("LEFT")
            slot.lead:SetJustifyV("TOP")
            slot.lead:SetSpacing(6)
            slot.lead:SetWordWrap(true)
            ns.ThemeText(slot.lead, SkaldAPI.C_BODY[1], SkaldAPI.C_BODY[2], SkaldAPI.C_BODY[3])
            slot.body = panel:CreateFontString(nil, "OVERLAY", "SkaldSaga")
            slot.body:SetWidth(CW)
            slot.body:SetJustifyH("LEFT")
            slot.body:SetJustifyV("TOP")
            slot.body:SetSpacing(6)
            slot.body:SetWordWrap(true)
            ns.ThemeText(slot.body, SkaldAPI.C_BODY[1], SkaldAPI.C_BODY[2], SkaldAPI.C_BODY[3])
            slot.body:SetPoint("TOPLEFT", slot.title, "BOTTOMLEFT", 0, -32)
            slot.middle = panel:CreateFontString(nil, "OVERLAY", "SkaldSaga")
            slot.middle:SetJustifyH("LEFT")
            slot.middle:SetJustifyV("TOP")
            slot.middle:SetSpacing(6)
            slot.middle:SetWordWrap(true)
            ns.ThemeText(slot.middle, SkaldAPI.C_BODY[1], SkaldAPI.C_BODY[2], SkaldAPI.C_BODY[3])
            slot.middle:Hide()
            -- a faded ink sketch in a column of its own at the right of the text, as if drawn on the page
            slot.art = panel:CreateTexture(nil, "BACKGROUND")
            slot.art:SetSize(ART_W, ART_H)
            slot.art:SetPoint("TOPRIGHT", slot.title, "BOTTOMRIGHT", 0, -26)
            slot.art:SetAlpha(0.8)
            slot.art:Hide()
            if n == 1 then slot.title:SetPoint("TOPLEFT", x, 0)
            else slot.title:SetPoint("TOPLEFT", side.slots[n - 1].body, "BOTTOMLEFT", 0, -44) end
            side.slots[n] = slot
        end
        -- the picture that closes the Saga, under the Epilogue (its drawing sits in the lower half of its square)
        side.epilogue = panel:CreateTexture(nil, "BACKGROUND")
        side.epilogue:SetSize(400, 400)
        side.epilogue:SetPoint("BOTTOM", panel, "BOTTOMLEFT", x + CW / 2, 20)   -- moved under the text of the Epilogue when it is shown
        side.epilogue:SetTexture("Interface\\AddOns\\Skald\\Textures\\ui_saga_epilogue")
        side.epilogue:SetAlpha(0.92)
        side.epilogue:Hide()
        sides[i] = side
    end
    local empty = panel:CreateFontString(nil, "OVERLAY", "SkaldBody")
    empty:SetPoint("TOPLEFT", 0, -10)
    empty:SetWidth(CW)
    empty:SetJustifyH("LEFT")
    ns.ThemeText(empty, SkaldAPI.C_BODY[1], SkaldAPI.C_BODY[2], SkaldAPI.C_BODY[3])
    local pages, spread, heights = {}, 1, {}
    local fontSize = 16
    local function Spreads() return math.max(1, math.ceil(#pages / 2)) end
    local function Show()
        empty:SetText(#pages == 0 and UI.EMPTY or "")
        for i, side in ipairs(sides) do
            local number = (spread - 1) * 2 + i
            local page = pages[number] or {}
            local closing = false
            for _, c in ipairs(page) do if c.key == "epilogue" then closing = true end end
            side.epilogue:SetShown(closing)
            -- a chapter alone on its page (not the Epilogue) stands in the middle of it, and its sketch is drawn larger
            local alone = #page == 1 and page[1].key ~= "epilogue"
            local stackedArt = alone and SKETCH[page[1].key] ~= nil   -- a chapter alone with a sketch: the text above, the picture large below it, as the Epilogue
            local top = 0
            if stackedArt then
                top = 0   -- level with the title of the facing page (it stood 10 px lower: seen 2026-12-05)
            elseif alone then
                local okH, h = pcall(ChapterHeight, page[1], fontSize, CW)
                if okH and type(h) == "number" then top = -math.max(0, math.floor((PAGE_HEIGHT - h) / 2 - 10)) end
            end
            side.slots[1].title:ClearAllPoints()
            side.slots[1].title:SetPoint("TOPLEFT", side.x, top)
            for n, slot in ipairs(side.slots) do
                local c = page[n]
                if n > 1 then
                    local previous = page[n - 1]
                    local before = previous and heights[previous] or 0
                    local current = c and heights[c] or 0
                    local offset = math.max(before + SLOT_GAP, math.min(PAGE_HEIGHT / 2, PAGE_HEIGHT - current))
                    slot.title:ClearAllPoints()
                    slot.title:SetPoint("TOPLEFT", side.x, -offset)
                end
                slot.title:SetShown(c ~= nil)
                slot.rule:SetShown(c ~= nil)
                if slot.subtitle then slot.subtitle:SetShown(c ~= nil) end
                slot.body:SetShown(c ~= nil)
                if not c then slot.cap:Hide(); slot.capShadow:Hide(); slot.lead:Hide(); slot.middle:Hide() end
                if c then slot.title:SetText(c.title) end
                local art = c and SKETCH[c.key]
                if art == "camp" then
                    local okF, faction = pcall(UnitFactionGroup, "player")
                    art = (okF and faction == "Alliance") and "camp_alliance" or "camp_horde"
                end
                if art then slot.art:SetTexture("Interface\\AddOns\\Skald\\Textures\\ui_saga_" .. art) end
                -- the sketch of the scroll and quill fills more of its square than the others: drawn a little smaller, it weighs the same
                local scale = c and ART_SCALE[c.key] or 1
                slot.art:ClearAllPoints()
                if stackedArt and art then
                    slot.art:SetSize(170, 170)
                    slot.art:SetPoint("TOP", slot.body, "BOTTOM", 0, -14)
                else
                    slot.art:SetSize(ART_W * scale, ART_H * scale)
                    slot.art:SetPoint("TOPRIGHT", slot.title, "BOTTOMRIGHT", 0, -26)
                end
                slot.art:SetShown(art ~= nil)
                -- the text takes the width left by the sketch, and the chapter is as tall as the taller of the two
                if c then
                    local besideArt = art and not stackedArt
                    local okC, total = pcall(Compose, slot, c, besideArt and (CW - ART_W * scale - 8) or CW,
                        CW, besideArt and (ART_H * scale + 4) or nil)
                    if not okC then
                        if ns.NoteError then ns.NoteError("saga compose: " .. tostring(total)) end
                        slot.body:SetText(c.text)
                    elseif stackedArt and art and type(total) == "number" then
                        local artSize = math.min(170, math.max(56, PAGE_HEIGHT - TITLE_HEIGHT - total - 20))
                        slot.art:SetSize(artSize, artSize)
                    end
                end
                -- the closing picture starts just under the text of the Epilogue (its drawing is in the lower half of its square)
                if c and c.key == "epilogue" then
                    local available = PAGE_HEIGHT - (heights[c] or TITLE_HEIGHT) - 12
                    local pictureSize = math.min(400, math.max(160, available * 512 / 275))
                    side.epilogue:SetSize(pictureSize, pictureSize)
                    side.epilogue:ClearAllPoints()
                    side.epilogue:SetPoint("TOP", slot.body, "BOTTOM", 0, pictureSize * 189 / 512 - 12)
                end
            end
        end
    end
    local BaseShow = Show
    Show = function()
        BaseShow()
        if SkaldAPI.RefreshFooter then SkaldAPI.RefreshFooter() end
    end
    local function Refresh()
        local ok, built = pcall(ns.BuildSaga)
        if not ok then
            if ns.NoteError then ns.NoteError("saga: " .. tostring(built)) end
            built = {}
        end
        local size
        pcall(function() size = select(2, SkaldSaga:GetFont()) end)
        fontSize = (type(size) == "number" and size > 0) and size or 16
        heights = {}
        pages = ns.SagaPages(built, size, CW, function(c)
            local slot = sides[1].slots[1]
            slot.title:SetText(c.title)
            local scale = ART_SCALE[c.key] or 1
            local besideArt = SKETCH[c.key] and c.key ~= "prologue"
            local okH, h = pcall(Compose, slot, c, besideArt and (CW - ART_W * scale - 8) or CW,
                CW, besideArt and (ART_H * scale + 4) or nil)
            local height = okH and type(h) == "number" and (TITLE_HEIGHT + h) or ChapterHeight(c, fontSize, CW)
            heights[c] = height
            return height
        end)
        if spread > Spreads() then spread = Spreads() end
        Show()
    end
    -- a button to hear the whole Saga read aloud, when the client has text-to-speech
    if ns.SpeechAvailable and ns.SpeechAvailable() and SkaldAPI.MakeButton then
        local button = SkaldAPI.MakeButton(panel, 80, 24, UI.LISTEN)
        button:SetScript("OnClick", function()
            if ns.Speaking() then ns.StopSpeaking()
            else
                local texts = {}
                for _, c in ipairs(ns.BuildSaga()) do texts[#texts + 1] = c.title .. ". \n\n" .. c.text end
                ns.SpeakTexts(texts)
            end
            if ns.SpeechChanged then ns.SpeechChanged() end
        end)
        button:SetPoint("BOTTOMRIGHT", panel, "BOTTOMRIGHT", 0, -6)
        ns.SpeechChanged = function() button.text:SetText(ns.Speaking() and UI.STOP or UI.LISTEN) end
    end
    local pager = {
        Turn = function(delta) spread = math.max(1, math.min(Spreads(), spread + delta)); Show() end,
        CanPrev = function() return spread > 1 end,
        CanNext = function() return spread < Spreads() end,
        Current = function() return spread end,
        Count = function() return Spreads() end,
    }
    Refresh()
    return Refresh, pager
end

SkaldAPI.AddTab("saga", UI.TAB, BuildSagaTab)
