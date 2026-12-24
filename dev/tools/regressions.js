// Regression scenarios: things that went wrong once (or nearly), each run in a fresh simulated game.
// Run: node tools/regressions.js   (also run by checks.js; exit code 1 when one fails)
const { lua, lauxlib, lualib, to_luastring, to_jsstring } = require('fengari');
const fs = require('fs');
const path = require('path');

// Each scenario has a Lua state of its own, so they are shared out among a few processes (SKALD_SHARD = "part/parts");
// the parts say how many scenarios they saw and ran, and the whole fails if one was left out.
const [PART, PARTS] = (process.env.SKALD_SHARD || '').split('/').map(Number);
if (!PARTS) {
  const { spawn } = require('child_process');
  const parts = Math.max(1, Math.min(8, require('os').cpus().length));
  const one = i => new Promise(done => {
    const p = spawn(process.execPath, [__filename], { env: { ...process.env, SKALD_SHARD: `${i}/${parts}` } });
    let out = '', err = '';
    p.stdout.setEncoding('utf8'); p.stderr.setEncoding('utf8');
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
    p.on('close', code => done({ code, out, err }));
  });
  Promise.all(Array.from({ length: parts }, (_, i) => one(i))).then(results => {
    let ran = 0, bad = 0;
    const seen = new Set();
    console.log('Regressions');
    for (const r of results) {
      const m = r.out.match(/^SHARD (\d+) of (\d+)$/m);
      if (m) { ran += +m[1]; seen.add(+m[2]); }
      if (!m || r.code) bad++;
      for (const l of r.out.split('\n')) if (l && !/^(SHARD |Regressions$)/.test(l)) console.log(l);
      if (r.err) console.log(r.err);
    }
    const whole = seen.size === 1 && seen.has(ran);
    if (!whole) console.log(`  FAIL  scenarios left out: ran ${ran} of ${[...seen].join('/')}`);
    console.log(bad || !whole ? '\nRegressions FAILED' : `\nAll regressions passed (${ran})`);
    process.exit(bad || !whole ? 1 : 0);
  });
  return;
}
let scenario = 0, ranHere = 0;

const ADDONS = path.resolve(__dirname, '../../..');
const FILES = [['LOC', 'Locales.lua'], ['CUR', 'Curated.lua'], ['XPT', 'XPTiers.lua'], ['CH', 'Skald.lua'], ['AT', 'Atlas.lua'], ['GL', 'Goals.lua'], ['SG', 'Saga.lua'], ['ZC', 'ZoneCard.lua'], ['CT', 'Cartographer.lua'], ['PV', 'Pvp.lua'], ['BK', 'Backup.lua'], ['SR', 'Search.lua'], ['BD', 'Bard.lua'], ['CM', 'Comms.lua'], ['CR', 'Chronicle.lua'], ['GT', 'ChronicleTab.lua']];
let failed = 0;

// Each file is parsed once per process and handed to the scenarios compiled: parsing 3 MB of Lua again for every one of
// them was most of the time of the whole suite. The names of the functions and lines are kept, so an error reads the same.
const CHUNK = { LOC: 'L', CUR: 'U', XPT: 'X', CH: 'C', AT: 'A', GL: 'G', SG: 'S', ZC: 'Z', CT: 'T', PV: 'P', BK: 'B', SR: 'R', BD: 'D', CM: 'M', CR: 'H', GT: 'GT' };   // the names the scenarios load them by
const COMPILED = new Map();
function compiled(k, f) {
  if (!COMPILED.has(k)) {
    const L = lauxlib.luaL_newstate();
    const src = fs.readFileSync(path.join(ADDONS, 'Skald', f));
    if (lauxlib.luaL_loadbuffer(L, new Uint8Array(src), null, to_luastring('=' + CHUNK[k]))) throw new Error(to_jsstring(lua.lua_tolstring(L, -1)));
    const out = [];
    if (lua.lua_dump(L, (_, p, size) => { out.push(Buffer.from(p.slice(0, size))); return 0; }, null, false)) throw new Error('cannot compile ' + f);
    COMPILED.set(k, new Uint8Array(Buffer.concat(out)));
  }
  return COMPILED.get(k);
}

// The game, as far as the addon can tell. `pre` runs before the addon loads (saved data, game answers);
// `body` runs after the login and must leave "ok" or a message in RES.
function run(name, { pre = '', body, settle = true }) {
  if (scenario++ % PARTS !== PART) return;
  ranHere++;
  const L = lauxlib.luaL_newstate(); lualib.luaL_openlibs(L);
  const exec = c => { if (lauxlib.luaL_dostring(L, to_luastring(c))) throw new Error(to_jsstring(lua.lua_tolstring(L, -1))); };
  const set = (k, v) => { lua.lua_pushstring(L, to_luastring(v)); lua.lua_setglobal(L, to_luastring(k)); };
  try {
    exec(fs.readFileSync(path.join(__dirname, 'mock.lua'), 'utf8'));
    for (const [k, f] of FILES) { lua.lua_pushstring(L, compiled(k, f)); lua.lua_setglobal(L, to_luastring(k)); }
    exec(`__locale="enUS"; frames={}; SkaldDB={}; SkaldCharDB=nil; FONTS={}
TIMERS={}; C_Timer={After=function(t,fn) table.insert(TIMERS,fn) end}
function runTimers() local t=TIMERS TIMERS={} for _,fn in ipairs(t) do fn() end end
function GetGuildInfo() return nil end; function IsInInstance() return false,"none" end
function UnitXPMax() return 100000 end; function UnitXP() return 0 end
function UnitLevel() return 20 end; function UnitName() return "Tester" end; function UnitExists() return false end
function GetQuestID() return 0 end; function UnitGUID() return "P1" end
function UnitClass() return "Hunter","HUNTER" end; function UnitRace() return "Human","Human" end
function SetPortraitTexture() end; function GetZoneText() return "Elwynn Forest" end
NOW = os.time({year=2026,month=10,day=20,hour=10,min=0,sec=0}); function time(t) if t then return os.time(t) end return NOW end
function GetStatisticsCategoryList() return {} end; function GetStatistic() return "--" end; function GetMoney() return 0 end
Minimap=CreateFrame("Frame","Minimap",UIParent); function GetCursorPosition() return 100,100 end
C_Map={GetMapInfo=function(id) if id==1439 then return {mapType=3,name="Darkshore",parentMapID=12} end if id==12 then return {mapType=2,name="Kalimdor",parentMapID=0} end end,
  GetBestMapForUnit=function() return 1439 end}
C_QuestLog={GetTitleForQuestID=function(q) if q==77 then return "Wanted: Jai'vhanel" end end}
C_Item={GetItemNameByID=function(id) if id==555 then return "Worn Hatchet" end end}
function fire(ev,...) for _,f in ipairs(frames) do if f._OnEvent then f._OnEvent(f,ev,...) end end end
function btn(label) for pass=1,2 do for i=#frames,1,-1 do local f=frames[i]; local tx=rawget(f,"text"); if tx and rawget(tx,"_text")==label and f._OnClick and (pass==2 or type(rawget(f,"top"))=="number") then return f end end end end   -- a tab of the book first: a filter of the Search tab can carry the same word (Journeys, Deeds)
function count(k) local n=0 for _,e in ipairs(SkaldCharDB.entries) do if e.kind==k then n=n+1 end end return n end
${pre}
ns={}
assert(load(LOC,"=L"))("Skald",ns); assert(load(CUR,"=U"))("Skald",ns); assert(load(XPT,"=X"))("Skald",ns)
assert(load(CH,"=C"))("Skald",ns); assert(load(AT,"=A"))("Skald",ns); assert(load(GL,"=G"))("Skald",ns); assert(load(SG,"=S"))("Skald",ns); assert(load(ZC,"=Z"))("Skald",ns); assert(load(CT,"=T"))("Skald",ns); assert(load(PV,"=P"))("Skald",ns); assert(load(BK,"=B"))("Skald",ns); assert(load(SR,"=R"))("Skald",ns); assert(load(BD,"=D"))("Skald",ns); assert(load(CM,"=M"))("Skald",ns); assert(load(CR,"=H"))("Skald",ns); assert(load(GT,"=GT"))("Skald",ns)
function finishStartup()
  for i=1,100 do
    if not ns.MaintenanceState or ns.MaintenanceState().pending==0 then return end
    runTimers()
  end
  error("maintenance failed to settle")
end
fire("ADDON_LOADED","Skald"); fire("PLAYER_LOGIN"); runTimers(); runTimers()
${settle ? 'finishStartup()' : ''}
RES = "no result"
local okRun, err = pcall(function()
${body}
end)
if not okRun then RES = "error: " .. tostring(err) end`);
    lua.lua_getglobal(L, to_luastring('RES'));
    const res = to_jsstring(lua.lua_tolstring(L, -1));
    if (res === 'ok') console.log('  ok    ' + name);
    else { failed++; console.log('  FAIL  ' + name + ': ' + res); }
  } catch (e) { failed++; console.log('  FAIL  ' + name + ': ' + e.message); }
}

const SAVED = (entries, extra = '') => `SkaldCharDB = { entries = ${entries}, visited = {}, flags = {}, guid = "P1", ${extra} }`;

console.log('Regressions');

run('maintenance runs one job per timer turn, coalesces duplicates and survives a failed job', {
  body: `local calls={}
local n=0
ns.QueueMaintenance("test-one",function() n=n+1; calls[#calls+1]="one" end)
ns.QueueMaintenance("test-one",function() error("duplicate ran") end)
ns.QueueMaintenance("test-error",function() error("expected maintenance failure") end)
ns.QueueMaintenance("test-last",function() calls[#calls+1]="last" end)
assert(#calls==0,"work ran synchronously")
runTimers(); assert(#calls==1 and n==1,"jobs shared a turn")
runTimers(); assert(#calls==1,"job after failure ran in same turn")
runTimers(); assert(calls[2]=="last","queue stopped on failure")
assert(ns.MaintenanceState().pending==0,"queue not drained")
assert(SkaldDB.errors[#SkaldDB.errors]:find("test-error",1,true),"failure not reported")
RES="ok"`,
});
run('combat pauses login maintenance but recording is active, and work resumes once', {
  settle: false,
  pre: `function InCombatLockdown() return true end`,
  body: `assert(ns.MaintenanceState().pending>0,"no deferred work")
local before=ns.MaintenanceState().completed
local homes=count("home")
fire("HEARTHSTONE_BOUND","Test Inn")
assert(count("home")==homes+1,"recording blocked by startup")
runTimers(); runTimers()
assert(ns.MaintenanceState().completed==before,"maintenance ran in combat")
function InCombatLockdown() return false end
finishStartup()
assert(ns.MaintenanceState().pending==0 and ns.MaintenanceState().completed>before,"queue never resumed")
local done=ns.MaintenanceState().completed
runTimers(); assert(ns.MaintenanceState().completed==done,"completed work repeated")
RES="ok"`,
});
run('logout invalidates pending maintenance callbacks', {
  body: `local ran=false
ns.QueueMaintenance("should-not-run",function() ran=true end)
fire("PLAYER_LOGOUT"); runTimers(); runTimers()
assert(not ran and ns.MaintenanceState().pending==0,"work survived logout")
RES="ok"`,
});



run('recovered levels update their historical day and closed summary, once', {
  body: `local db=SkaldCharDB
local old=NOW-86400
local key=date("%Y-%m-%d",old)
db.entries={{kind="level",arg=2,t=old,zone="Darkshore",idx=1}, {kind="level",arg=5,t=old+200,zone="Darkshore",idx=1}, {kind="day",arg=key,t=old+300,day={l=2},idx=1}}
db.days[key]={l=2,done=true,last=old+300}
local today=db.today
local before=db.days[today].l
function UnitLevel(u) return u=="player" and 5 end
ns.CatchUpLevels(); ns.CatchUpLevels()
assert(db.days[today].l==before,"recovered levels counted today")
assert(db.days[key].l==4,"historical counter not updated")
local summary
for _,e in ipairs(db.entries) do if e.kind=="day" then summary=e end end
assert(summary.day.l==4,"closed summary not updated")
assert(db.days[key].last==old+300,"historical last activity moved")
RES="ok"`,
});
run('available kill counter wins over XP estimate, including zero; missing counter falls back', {
  body: `SkaldCharDB.stats.counts.kill=113
SkaldAPI.GameFacts=function() return {kills=65} end
assert(ns.GoalFacts().kills==65,"estimate overrides game")
SkaldAPI.GameFacts=function() return {kills=0} end
assert(ns.GoalFacts().kills==0,"zero is an available counter")
SkaldAPI.GameFacts=function() return {} end
assert(ns.GoalFacts().kills==113,"missing fallback")
RES="ok"`,
});
for (const [loc,word] of [['ptBR','estimativa'],['enUS','estimate'],['frFR','estimation'],['esES','estimación'],['esMX','estimación'],['deDE','geschätzt']]) {
  run('daily kill estimates are identified, including legacy pages: '+loc, {
    pre: `__locale="${loc}"`,
    body: `local e={kind="day",arg="2020-01-01",idx=1,day={k=113}}
assert(SkaldAPI.Render(e):find("${word}",1,true),"legacy estimate unlabelled")
e.day.kEstimated=true
assert(SkaldAPI.Render(e):find("${word}",1,true),"estimate unlabelled")
e.day.kEstimated=false
assert(not SkaldAPI.Render(e):find("${word}",1,true),"measured count labelled estimated")
RES="ok"`,
  });
}
run('zone kills discard ambiguous crossings, loading gaps, and old saved baselines', {
  body: `local total,here=100,1438
function GetStatistic(id) if id==107 then return tostring(total) end return "--" end
C_Map.GetBestMapForUnit=function() return here end
ns.ZoneCard.ZoneMap=function(id) return id end
SkaldCharDB.killBase=5; SkaldCharDB.zoneKills=nil
ns.TrackKills()
assert(not SkaldCharDB.zoneKills,"old session delta attributed")
total=110; ns.TrackKills()
assert(SkaldCharDB.zoneKills[1438]==10,"same zone delta lost")
here=1457; total=120; ns.TrackKills()
assert(not SkaldCharDB.zoneKills[1457],"crossing delta attributed to city")
total=123; ns.TrackKills()
assert(SkaldCharDB.zoneKills[1457]==3,"new zone delta lost")
here=nil; total=125; ns.TrackKills()
here=1438; total=130; ns.TrackKills()
assert(SkaldCharDB.zoneKills[1438]==10,"loading gap attributed")
assert(SkaldCharDB.zoneKillsUnassigned==17,"ambiguous delta not retained separately")
RES="ok"`,
});
run('lore keeps identical dialogue from different characters and languages separately', {
  body: `SlashCmdList.SKALD("probe lore")
function GetGossipText() return "The same greeting." end
function GetRealmName() return "Moonshade" end
function UnitGUID() return "character-A" end
function UnitName(u) return u=="player" and "Aelyndra" or "Speaker" end
fire("GOSSIP_SHOW"); fire("GOSSIP_SHOW")
function UnitGUID() return "character-B" end
fire("GOSSIP_SHOW")
__locale="frFR"; fire("GOSSIP_SHOW")
local items=SkaldDB.loreProbe.items
assert(#items==3,"captures merged")
assert(items[1].guid=="character-A" and items[2].guid=="character-B","missing identity")
assert(items[1].character=="Aelyndra" and items[1].realm,"missing character/realm")
assert(items[3].locale=="frFR","missing locale")
RES="ok"`,
});



// Real diary findings: Aelyndra, Forever, 2026-11-05. No private saved data in fixtures.
for (const loc of ['ptBR', 'enUS', 'frFR', 'esES', 'esMX', 'deDE']) {
  run('Aelyndra quest stories override old misleading types and racial flavours: ' + loc, {
    pre: `__locale="${loc}"; function UnitSex() return 3 end`,
    body: `local expected = {
      ptBR = { [5621]="curei", [99053]="resgate", [922]="semente", [6342]="hipogrifo" },
      enUS = { [5621]="healed", [99053]="rescue", [922]="seed", [6342]="hippogryph" },
      frFR = { [5621]="soigné", [99053]="secours", [922]="graine", [6342]="hippogriffe" },
      esES = { [5621]="sanar", [99053]="rescatar", [922]="semilla", [6342]="hipogrifo" },
      esMX = { [5621]="sanar", [99053]="rescatar", [922]="semilla", [6342]="hipogrifo" },
      deDE = { [5621]="heilte", [99053]="Rettung", [922]="Samen", [6342]="Hippogryph" }
    }
    for id, word in pairs(expected[GetLocale()]) do
      for _, flavour in ipairs({false, "race_NightElf_quest"}) do
        local e = {kind="quest", q=id, arg="Saved quest title", npc="Saved NPC", qtype="fight", idx=38, fl=flavour or nil, tier=1}
        local t = SkaldAPI.Render(e)
        assert(t:find(word, 1, true), id .. ": " .. t)
        assert(t:find("Saved quest title", 1, true) and not t:find("{", 1, true), t)
        assert(e.qtype == "fight" and e.idx == 38 and e.tier == 1, "saved event changed")
        assert(not ns.CURATED[id].tier, "story must not promote quest rarity")
      end
    end
    RES="ok"`,
  });
}
run('Aelyndra Portuguese grammar, female guardian, Eluna and terrace article', {
  pre: `__locale="ptBR"; function UnitSex() return 3 end`,
  body: `local skill=SkaldAPI.Render({kind="skill",arg="Esfolamento 75",idx=1})
    assert(skill:find("como eu o moldo",1,true),skill)
    local quest={kind="quest",arg="Carrancarvalho",fl="race_NightElf_quest",idx=11}
    local female=SkaldAPI.Render(quest)
    assert(female:find("Uma guardiã",1,true),female)
    function UnitSex() return 2 end
    local male=SkaldAPI.Render(quest)
    assert(male:find("Um guardião",1,true),male)
    local death=SkaldAPI.Render({kind="death",arg="Teldrassil",fl="race_NightElf_death",idx=1})
    assert(death:find("Eluna",1,true) and not death:find("Elune",1,true),death)
    local hearth=SkaldAPI.Render({kind="hearth",arg="Terraço dos Artesãos",fl="race_NightElf_hearth",idx=6})
    assert(hearth:find("ao Terraço dos Artesãos",1,true),hearth)
    RES="ok"`,
});

run('changing the language does not write the professions again', {
  pre: `${SAVED('{}', 'skills = { ["Culinária"] = 0, ["Pesca"] = 0 }, skillsInit = true')}
function GetProfessions() return 1, 2 end
function GetProfessionInfo(i) if i == 1 then return "Cooking", nil, 1, nil, nil, nil, 185 end return "Fishing", nil, 1, nil, nil, nil, 356 end`,
  body: `fire("SKILL_LINES_CHANGED"); runTimers()
RES = (count("profession") == 0 and SkaldCharDB.skills.cooking ~= nil and SkaldCharDB.skills["Culinária"] == nil) and "ok" or ("professions: " .. count("profession"))`,
});

run('old pages are told in the current language, by id', {
  pre: `${SAVED(`{
  { t = 1792000000, kind = "zone", arg = "Costa Negra", zone = "Costa Negra", m = 1439, idx = 1 },
  { t = 1792000100, kind = "loot", arg = "|cffffffff|Hitem:555::::::::15:::::|h[Machadinha Desgastada]|h|r", zone = "Costa Negra", m = false, idx = 1 },
  { t = 1792000200, kind = "quest", arg = "PROCURA-SE: Jai'vhanel", q = 77, zone = "Costa Negra", m = 1439, tier = 1, idx = 1 },
  { t = 1792000300, kind = "skill", arg = "Esfolamento 75", zone = "Costa Negra", m = 1439, idx = 1 },
}`, 'skills = { skinning = 1 }, skillsInit = true')}
function GetProfessions() return 1 end
function GetProfessionInfo() return "Skinning", nil, 80, nil, nil, nil, 393 end`,
  body: `fire("SKILL_LINES_CHANGED"); runTimers(); SlashCmdList.SKALD("tidy")
local e = SkaldCharDB.entries
local bad = {}
for i = 1, 4 do if e[i].zone ~= "Darkshore" then bad[#bad+1] = "zone " .. i .. "=" .. tostring(e[i].zone) end end
if not e[2].arg:find("Worn Hatchet", 1, true) then bad[#bad+1] = "item " .. e[2].arg end
if e[3].arg ~= "Wanted: Jai'vhanel" then bad[#bad+1] = "quest " .. e[3].arg end
if e[4].arg ~= "Skinning 75" then bad[#bad+1] = "skill " .. e[4].arg end
RES = #bad == 0 and "ok" or table.concat(bad, "; ")`,
});

run('/skald tidy removes a repeated profession or land, keeping the first', {
  pre: SAVED(`{
  { t = 1792000000, kind = "profession", arg = "Culinária", pf = "cooking", zone = "x", idx = 1 },
  { t = 1792000100, kind = "profession", arg = "Cooking", pf = "cooking", zone = "x", idx = 1 },
  { t = 1792000200, kind = "profession", arg = "Fishing", zone = "x", idx = 1 },
  { t = 1792000300, kind = "profession", arg = "Pesca", zone = "x", idx = 1 },
}`),
  body: `SlashCmdList.SKALD("tidy")
RES = count("profession") == 2 and "ok" or ("professions left: " .. count("profession"))`,
});

run('/skald forgetpet removes a companion from the list', {
  pre: SAVED('{}', 'pets = { Rex = { t = 1, fam = "Wolf", lv = 5 }, Luna = { t = 2, fam = "Cat", lv = 6 } }'),
  body: `SlashCmdList.SKALD("forgetpet rex")
RES = (SkaldCharDB.pets.Rex == nil and SkaldCharDB.pets.Luna ~= nil) and "ok" or "the pet is still there"`,
});

run('a quest page shows the title in the language of now, not the one it was written in', {
  pre: `C_QuestLog = { GetTitleForQuestID = function(id) if id == 777 then return "Hunting the Wolves" end end }`,
  body: `local e = { kind = "quest", arg = "Caçando os Lobos", q = 777, tier = 2, idx = 1 }
local old = { kind = "quest", arg = "Caçando os Lobos", q = 778, tier = 2, idx = 1 }
local a, b = SkaldAPI.Render(e), SkaldAPI.Render(old)
RES = (a:find("Hunting the Wolves", 1, true) and not a:find("Caçando", 1, true) and b:find("Caçando os Lobos", 1, true)) and "ok" or ("quest title: " .. a .. " / " .. b)`,
});

// Seen in a Portuguese client with QuestDB installed: the game gave no title for a quest already handed in, and the page told
// the English title of QuestDB ("You Survived!") instead of the one written down in Portuguese at the hand-in.
run('a quest title: when the game gives none, a client that is not English keeps the title written down, not the English one of QuestDB; an English client may use QuestDB', {
  pre: `__locale = "ptBR"
C_QuestLog = { GetTitleForQuestID = function() return nil end }
LibStub = function(name) if name ~= "LibQuestDB-1.0" then return nil end return { GetQuest = function(_, id) return { title = "You Survived!" } end } end`,
  body: `local pt = SkaldAPI.Render({ kind = "quest", arg = "Voce Sobreviveu!", q = 9279, tier = 2, idx = 1 })
__locale = "enUS"
local en = SkaldAPI.Render({ kind = "quest", arg = "Sobreviveu", q = 9280, tier = 2, idx = 1 })
RES = (pt:find("Voce Sobreviveu!", 1, true) and not pt:find("You Survived!", 1, true) and en:find("You Survived!", 1, true)) and "ok"
  or ("pt: " .. pt .. " / en: " .. en)`,
});

// Seen in the Portuguese client: "Em Ilha Névoa Lazúli perdi", "e Ilha Névoa Lazúli começou". The phrases are written for a name with
// no article (Durotar), which is wrong for a name of a thing with a gender ("na Ilha", "no Vale", "das Planícies").
const PT_BAD_BEFORE = `local function bareBefore(pre)
  return pre == "" or pre:match("[Ee]m $") or pre:match("[Dd]e $") or pre:match("[ ,]e $") or pre:match("por $") or pre:match("[%.!?:] $") or pre:match(", $")
end`;

run('Portuguese: a place name takes its article and its contraction (na Ilha, no Vale, das Planícies, à Ilha), a name with none is left alone, and other languages are untouched', {
  pre: `__locale = "ptBR"`,
  body: `local A = ns.PlaceArticles
local ok, bad = true, {}
local function chk(phrase, name, want)
  local got = A(phrase, name, "%s")
  if got ~= want then ok = false; bad[#bad + 1] = phrase .. " [" .. name .. "] gave " .. tostring(got) .. ", wanted " .. want end
end
chk("Caí em %s, mas", "Ilha Névoa Lazúli", "Caí na %s, mas")
chk("Em %s, uma voz", "Ilha Névoa Lazúli", "Na %s, uma voz")
chk("%s me recebeu como sempre", "Vale Ammen", "O %s me recebeu como sempre")
chk("A estrada acabou, e %s começou.", "Ilha Névoa Lazúli", "A estrada acabou, e a %s começou.")
chk("de volta a %s.", "Ilha Névoa Lazúli", "de volta à %s.")
chk("de volta a %s.", "Vale Ammen", "de volta ao %s.")
chk("O vento de %s cheirava", "Planícies Áridas", "O vento das %s cheirava")
chk("Meu povo vela por %s há tempo", "Ilha Névoa Lazúli", "Meu povo vela pela %s há tempo")
chk("Sem caminhada longa desta vez: %s e um lugar", "Vale Ammen", "Sem caminhada longa desta vez: o %s e um lugar")
chk("Chegou. %s vai durar", "Ilha Névoa Lazúli", "Chegou. A %s vai durar")
chk("Em %s, só restava eu", "Durotar", "Em %s, só restava eu")
chk("Caí em %s, mas", "Orgrimmar", "Caí em %s, mas")
chk('O lugar "%s" é', "Ilha Névoa Lazúli", 'O lugar "%s" é')
__locale = "enUS"
chk("Caí em %s, mas", "Ilha Névoa Lazúli", "Caí em %s, mas")
RES = ok and "ok" or table.concat(bad, " ; ")`,
});

run('Portuguese: in every phrase of the lands, the dead, the hearth and the dungeons the name comes with its article, whichever phrase a page was told with', {
  pre: `__locale = "ptBR"
${PT_BAD_BEFORE}`,
  body: `local P = ns.LOCALES.ptBR.phrases
local place = "Ilha Névoa Lazúli"
local bad, n = {}, 0
local function wanted(name)
  return name == "zone" or name == "death" or name == "revive" or name == "reviveHealer" or name == "hearth" or name == "home" or name == "dungeon"
    or name:find("^race_.*_zone$") or name:find("^race_.*_death$") or name:find("^class_.*_death$") or name:find("^tone_.*_zone$") or name:find("^tone_.*_death$") or name:find("^tone_.*_dungeon$")
end
for name, list in pairs(P) do
  if type(list) == "table" and wanted(name) then
    for i, ph in ipairs(list) do
      if type(ph) == "string" then
        n = n + 1
        local s = string.format(ns.PlaceArticles(ph, place, "%s"), place)
        local at = s:find(place, 1, true)
        if at and bareBefore(s:sub(1, at - 1)) then bad[#bad + 1] = name .. "#" .. i .. ": " .. s:sub(1, 70) end
      end
    end
  end
end
-- and the way a page is really told: the entry of a land, a fall, a rising, the hearth and a dungeon
for _, kind in ipairs({ "zone", "death", "revive", "hearth", "home", "dungeon" }) do
  for i = 1, 12 do
    local text = SkaldAPI.Render({ kind = kind, arg = place, zone = place, idx = i })
    local at = text:find(place, 1, true)
    if at and bareBefore(text:sub(1, at - 1)) then bad[#bad + 1] = "page " .. kind .. " " .. i .. ": " .. text:sub(1, 70) end
  end
end
RES = (#bad == 0 and n > 300) and "ok" or (n .. " phrases, bad (" .. #bad .. "): " .. table.concat(bad, " ; "):sub(1, 600))`,
});

run('Portuguese: flight and reunion pages contract feminine, masculine and plural places while keeping bare proper names', {
  pre: `__locale = "ptBR"`,
  body: `for _, row in ipairs({
  { "Ilha Névoa Lazúli", "na", "da" }, { "Vale Ammen", "no", "do" },
  { "Ilhas do Eco", "nas", "das" }, { "Durotar", "em", "de" }
}) do
  local place, em, de = row[1], row[2], row[3]
  local flight = SkaldAPI.Render({ kind = "flight", arg = place, idx = 1 })
  local reunion = SkaldAPI.Render({ kind = "reunion", arg = "Aria", pn = place, idx = 1 })
  assert(flight:find("céus " .. de .. " " .. place, 1, true), flight)
  assert(reunion:find("ao meu lado " .. em .. " " .. place, 1, true), reunion)
  assert(reunion:find("Aria", 1, true), reunion)
end
RES = "ok"`,
});

run('Portuguese: the Saga tells the place of birth with its article ("na Ilha Névoa Lazúli, em Kalimdor") in every opening it has', {
  pre: `__locale = "ptBR"
${PT_BAD_BEFORE}
function UnitRace() return "Draenei", "Draenei", 11 end
function UnitLevel() return 1 end
C_Map.GetBestMapForUnit = function() return 1943 end
C_Map.GetMapInfo = function(id)
  if id == 1943 then return { name = "Ilha Névoa Lazúli", parentMapID = 1414, mapType = 3 } end
  if id == 1414 then return { name = "Kalimdor", parentMapID = 947, mapType = 2 } end
end`,
  body: `local seen, kalimdor, bad = 0, 0, {}
for k = 0, 79 do
  SkaldCharDB.stats.first = 1790000000 + k * 777777
  local ch = ns.BuildSaga()[1]
  local text = ch and ch.text or ""
  local at = text:find("Ilha Névoa Lazúli", 1, true)
  if at then
    seen = seen + 1
    if bareBefore(text:sub(1, at - 1)) then bad[#bad + 1] = text:sub(math.max(1, at - 25), at + 30) end
  end
  if text:find("em Kalimdor", 1, true) then kalimdor = kalimdor + 1 end
end
RES = (#bad == 0 and seen > 10 and kalimdor > 5) and "ok" or ("seen=" .. seen .. " kalimdor=" .. kalimdor .. " bad (" .. #bad .. "): " .. table.concat(bad, " | "):sub(1, 500))`,
});

// Seen in the Portuguese client: the same phrase of a goal twice in one page, for two goals of different seals. The window that keeps a
// phrase from coming back (the last five of a kind) was kept for each seal; for the goals it is one.
run('goal pages do not repeat a phrase within five pages, whatever the seal of each goal', {
  body: `local ids = { "level10", "zones3", "quests50", "bosses1", "repHonored" }
for i = 1, 40 do SkaldAPI.AddEntry("goal", ids[(i - 1) % 5 + 1], nil, { tier = (i - 1) % 5 + 1 }) end
local goals = {}
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "goal" then goals[#goals + 1] = e end end
local repeated = 0
for i = 1, #goals do for j = i + 1, math.min(i + 5, #goals) do if goals[i].idx == goals[j].idx then repeated = repeated + 1 end end end
RES = (#goals >= 40 and repeated == 0) and "ok" or ("goals " .. #goals .. ", a phrase back within five pages " .. repeated .. " times")`,
});

run('the voice of each old race has its lines for a quest in every supported locale: at least eight, one title each, no number, nothing of a later time', {
  body: `local bad, count = {}, 0
local locales={ "enUS", "ptBR", "frFR", "esES", "esMX", "deDE" }
for _, loc in ipairs(locales) do
  local P = ns.LOCALES[loc].phrases
  for _, race in ipairs({ "Human", "Dwarf", "NightElf", "Gnome", "Orc", "Scourge", "Tauren", "Troll" }) do
    local pool = P["race_" .. race .. "_quest"]
    if type(pool) ~= "table" or #pool < 8 then bad[#bad + 1] = loc .. " " .. race .. ": " .. (pool and #pool or 0) .. " lines"
    else
      count = count + 1
      for i, ph in ipairs(pool) do
        local _, titles = ph:gsub("%%s", "")
        if titles ~= 1 or ph:find("%d") or ph:find("{") and not ph:find("{g:") then bad[#bad + 1] = loc .. " " .. race .. "#" .. i end
      end
    end
  end
end
RES = (#bad == 0 and count == 8 * #locales) and "ok" or ("pools=" .. count .. "; " .. table.concat(bad, " ; "))`,
});

run('the voice "Of My People": a quest of a race with lines of its own is told with them, a quest of the highest seals keeps its own telling, and a race without lines raises no error', {
  pre: `function UnitRace() return "Orc", "Orc", 2 end`,
  body: `SkaldDB.tone = "kin"
local draw = math.random
math.random = function(...) if select("#", ...) > 0 then return draw(...) end return 0.1 end   -- the draw of the voice made certain
for i = 1, 30 do SkaldAPI.AddEntry("quest", "Quest " .. i, nil, { q = 700 + i, tier = 1 + (i % 2) }) end
SkaldAPI.AddEntry("quest", "Grand", nil, { q = 799, tier = 4 })
local own, other = 0, 0
local grand
for _, e in ipairs(SkaldCharDB.entries) do
  if e.kind == "quest" and e.arg ~= "Grand" then if e.fl == "race_Orc_quest" then own = own + 1 else other = other + 1 end end
  if e.arg == "Grand" then grand = e end
end
local fromPool = SkaldAPI.PoolFor(SkaldCharDB.entries[#SkaldCharDB.entries - 1]) == ns.LOCALES.enUS.phrases.race_Orc_quest
-- a race with no lines of its own (the Draenei of the Anniversary client)
function UnitRace() return "Draenei", "Draenei", 11 end
for i = 1, 10 do SkaldAPI.AddEntry("quest", "Other " .. i, nil, { q = 900 + i, tier = 2 }) end
math.random = draw
RES = (own == 30 and other == 0 and grand.fl ~= "race_Orc_quest" and fromPool and (SkaldDB.errors == nil)) and "ok"
  or ("own=" .. own .. " other=" .. other .. " grandfl=" .. tostring(grand and grand.fl) .. " fromPool=" .. tostring(fromPool) .. " errors=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

// The Anniversary client has two races the first Azeroth did not: the Draenei and the Blood Elves (the Burning Crusade). Their lines
// exist for that client only (no one can be of these races in Forever), and name what that time knew: the Naaru, the Sunwell...
// A long climb must not read the same: with the voice "Of My People", a race and a class, 700 quests, 100 falls, 60 levels and 150
// bosses are written and no line may take more than its share (a fixed seed keeps the draw the same on each run; dev/tools/variety.js
// prints the same figures for any race, class and language). The limits leave room; they fail when a pool is cut short again.
const CLIMB = (race, cls, loc, limits) => ({
  pre: `function UnitRace() return "${race}", "${race}", 2 end
function UnitClass() return "Class", "${cls}" end
function UnitLevel() return 30 end`,
  body: `SkaldDB.tone = "kin"; __locale = "${loc}"; math.randomseed(20261102)
local limits = ${limits}
local function told(e) local pool = SkaldAPI.PoolFor(e); return pool and pool[e.idx] end
local bad = {}
local function Measure(kind, n, make)
  local counts, pages, order = {}, 0, {}
  for i = 1, n do
    make(i)
    local e = SkaldCharDB.entries[#SkaldCharDB.entries]
    local ph = e and e.kind == kind and told(e)
    if ph then pages = pages + 1; order[pages] = ph; counts[ph] = (counts[ph] or 0) + 1 end
  end
  -- the share of pages whose line was told in one of the ten pages of the kind before (the goal: one in a hundred or less)
  local near = 0
  for i = 2, #order do for j = math.max(1, i - 10), i - 1 do if order[j] == order[i] then near = near + 1; break end end end
  if pages > 1 and near / (pages - 1) > 0.01 then bad[#bad + 1] = string.format("%s: %.1f%% of the pages repeat a line of the ten before", kind, 100 * near / (pages - 1)) end
  local distinct, top = 0, 0
  for _, c in pairs(counts) do distinct = distinct + 1; if c > top then top = c end end
  local share = pages > 0 and top / pages or 1
  local lim = limits[kind]
  if pages < n * 0.9 or share > lim[1] or distinct < lim[2] then bad[#bad + 1] = string.format("%s: %d pages, %d distinct (min %d), top %.1f%% (max %.1f%%)", kind, pages, distinct, lim[2], 100 * share, 100 * lim[1]) end
end
local QT, qi, zone = { "fight", "gather", "explore", "seek", "delivery" }, 0, "Somewhere"
Measure("quest", 700, function() qi = qi + 1; local r = math.random()
  local tier = r < 0.78 and 1 or r < 0.9 and 2 or r < 0.96 and 3 or r < 0.99 and 4 or 5
  SkaldAPI.AddEntry("quest", "Quest " .. qi, zone, { tier = tier, q = 90000 + qi, qtype = QT[math.random(#QT)], ql = 10, pl = 10 }) end)
Measure("death", 100, function() SkaldAPI.AddEntry("death", zone) end)
Measure("level", 60, function(i) SkaldAPI.AddEntry("level", i + 1) end)
Measure("boss", 150, function(i) local r = math.random(); local tries
  if r >= 0.85 then tries = (r < 0.95 and 1) or (r < 0.99 and 2) or 4 end
  SkaldAPI.AddEntry("boss", "Boss " .. i, zone, { tries = tries, tier = 2 + (i % 3) }) end)
RES = #bad == 0 and "ok" or table.concat(bad, " ; ")`,
});
run('a long climb in the voice "Of My People" (Orc, Warrior, English): no line takes more than its share of the pages of its kind', CLIMB('Orc', 'WARRIOR', 'enUS', '{ quest = { 0.05, 150 }, death = { 0.12, 24 }, level = { 0.12, 24 }, boss = { 0.09, 35 } }'));
run('a long climb in the voice "Of My People" (Draenei, Mage, Portuguese): no line takes more than its share of the pages of its kind', CLIMB('Draenei', 'MAGE', 'ptBR', '{ quest = { 0.05, 150 }, death = { 0.12, 24 }, level = { 0.12, 24 }, boss = { 0.09, 35 } }'));
run('a long climb in the voice "Of My People" (Scourge, Priest, French): no line takes more than its share of the pages of its kind', CLIMB('Scourge', 'PRIEST', 'frFR', '{ quest = { 0.05, 150 }, death = { 0.12, 24 }, level = { 0.12, 24 }, boss = { 0.09, 35 } }'));

run('French: the place takes its article after à, de, dans and sur (à la Forêt d\'Elwynn, au Mont Hyjal, aux Tarides, à l\'Île, d\'Elwynn), and a name no noun tells is left as it was', {
  pre: `__locale = "frFR"`,
  body: `local function say(phrase, name) return ns.PlaceArticles(phrase, name, "%s"):format(name) end
local nb = "\\194\\160"
local cases = {
  { "À %s, la route", "Forêt d'Elwynn", "À la Forêt d'Elwynn, la route" },
  { "J'ai marché à %s.", "Mont Hyjal", "J'ai marché au Mont Hyjal." },
  { "Je suis tombé à %s.", "Les Tarides", "Je suis tombé aux Tarides." },
  { "Le soir à %s.", "Île de Quel'Danas", "Le soir à l'Île de Quel'Danas." },
  { "Le vent de %s.", "Mont Hyjal", "Le vent du Mont Hyjal." },
  { "Le vent de %s.", "Plaines d'Arathi", "Le vent des Plaines d'Arathi." },
  { "Le vent de %s.", "Forêt d'Elwynn", "Le vent de la Forêt d'Elwynn." },
  { "Le vent de %s.", "Elwynn", "Le vent d'Elwynn." },
  { "Le vent de %s.", "Durotar", "Le vent de Durotar." },
  { "J'ai marché à %s.", "Durotar", "J'ai marché à Durotar." },
  { "Une nuit dans %s.", "Clairières de Tirisfal", "Une nuit dans les Clairières de Tirisfal." },
  { "Une nuit dans %s.", "Les Tarides", "Une nuit dans les Tarides." },
  { "%s" .. nb .. ": le début.", "Forêt d'Elwynn", "Forêt d'Elwynn" .. nb .. ": le début." },
  { "Contre %s.", "Mont Hyjal", "Contre Mont Hyjal." },
}
local bad = {}
for _, c in ipairs(cases) do local got = say(c[1], c[2]); if got ~= c[3] then bad[#bad + 1] = c[2] .. " -> " .. got end end
RES = #bad == 0 and "ok" or table.concat(bad, " ; ")`,
});

run('a phrase that names a time of the day ("this morning") is not followed by the line that sets the scene (the light of dusk, say)', {
  pre: `function UnitRace() return "Orc", "Orc", 2 end`,
  body: `SkaldDB.tone = "kin"
local P = ns.LOCALES.enUS.phrases
local function find(text) for i, l in ipairs(P.tone_kin_level) do if l == text then return i end end end
local named = find("I am stronger than I was this morning.")
local plain = find("I feel the change in my arms and in my judgement both.")
local dusk = ns.LOCALES.enUS.AMBIENT.dusk
local function hasScene(text) for _, l in ipairs(dusk) do if text:find(l, 1, true) then return true end end return false end
-- an odd number draws the scene line; the Orc has its own level lines, so the page is drawn from the plain pool of the voice
SkaldDB.tone = "kin"
local function render(idx) return SkaldAPI.Render({ kind = "level", arg = "5", idx = idx, hr = 18, race = "NoSuchRace" }) end
local a, b = render(named), render(plain)
RES = (named % 2 == 1 and plain % 2 == 1 and not hasScene(a) and hasScene(b)) and "ok" or ("named " .. tostring(named) .. " plain " .. tostring(plain) .. " | " .. a .. " | " .. b)`,
});

run('the first land of a new Orc is told with the lines of its first steps (race_Orc_start), once; a later land, or a character past level two, with the common ones', {
  pre: `function UnitRace() return "Orc", "Orc", 2 end
function UnitLevel() return 1 end
SkaldDB.tone = "kin"`,
  body: `local P = ns.LOCALES.enUS.phrases
local function zoneAt(name, m) function GetZoneText() return name end; C_Map.GetBestMapForUnit = function() return m end
  C_Map.GetMapInfo = function() return { name = name, mapType = 3, parentMapID = 12 } end
  NOW = NOW + 7200; fire("ZONE_CHANGED_NEW_AREA"); runTimers() end
zoneAt("Valley of Trials", 5001)
local first
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "zone" then first = first or e end end
local ok1 = first and first.fl == "race_Orc_start" and SkaldAPI.PoolFor(first) == P.race_Orc_start
function UnitLevel() return 20 end
local late
zoneAt("Elsewhere", 5002)
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "zone" and e ~= first then late = e end end
local ok2 = late and late.fl ~= "race_Orc_start"
-- every line holds the place once, and none holds a digit
local bad = {}
for _, loc in ipairs({ "enUS", "ptBR", "frFR", "esES", "esMX", "deDE" }) do
  for _, race in ipairs({ "Orc", "Human", "Dwarf", "Gnome", "NightElf", "Tauren", "Troll", "Scourge", "Draenei", "BloodElf" }) do
    local pool = ns.LOCALES[loc].phrases["race_" .. race .. "_start"]
    if type(pool) ~= "table" or #pool < 8 then bad[#bad + 1] = loc .. " " .. race .. " size" else
      for i, ph in ipairs(pool) do local _, n = ph:gsub("%%s", ""); if n ~= 1 or ph:find("%d") then bad[#bad + 1] = loc .. " " .. race .. "#" .. i end end
    end
  end
end
RES = (ok1 and ok2 and #bad == 0 and SkaldDB.errors == nil) and "ok" or ("first=" .. tostring(first and first.fl) .. " late=" .. tostring(late and late.fl) .. " bad=" .. table.concat(bad, ","))`,
});

run('the Draenei and the Blood Elves have lines of their own in every supported locale: for a land, a fall, a rising level and a quest', {
  body: `local bad, count = {}, 0
local kinds = { zone = 1, death = 1, quest = 1, kinLevel = 0 }   -- how many titles or places each line holds
local locales={ "enUS", "ptBR", "frFR", "esES", "esMX", "deDE" }
for _, loc in ipairs(locales) do
  local P = ns.LOCALES[loc].phrases
  for _, race in ipairs({ "Draenei", "BloodElf" }) do
    for kind, names in pairs(kinds) do
      local pool = P["race_" .. race .. "_" .. kind]
      if type(pool) ~= "table" or #pool < 8 then bad[#bad + 1] = loc .. " " .. race .. " " .. kind .. ": " .. (pool and #pool or 0)
      else
        count = count + 1
        for i, ph in ipairs(pool) do
          local _, n = ph:gsub("%%s", "")
          if n ~= names or (kind == "kinLevel" or kind == "quest") and ph:find("%d") or ph:find("{") and not ph:find("{g:") then bad[#bad + 1] = loc .. " " .. race .. " " .. kind .. "#" .. i end
        end
      end
    end
  end
end
RES = (#bad == 0 and count == 8 * #locales) and "ok" or ("pools=" .. count .. "; " .. table.concat(bad, " ; "))`,
});

run('a Draenei or a Blood Elf in the voice "Of My People": the level, the land, the fall and the quest are told with the lines of the race', {
  pre: `function UnitRace() return "Draenei", "Draenei", 11 end`,
  body: `SkaldDB.tone = "kin"
local draw = math.random
math.random = function(...) if select("#", ...) > 0 then return draw(...) end return 0.1 end
local function flavors(race)
  function UnitRace() return race, race, 11 end
  local seen = {}
  SkaldAPI.AddEntry("level", 4); seen.level = SkaldAPI.PoolFor(SkaldCharDB.entries[#SkaldCharDB.entries])
  SkaldAPI.AddEntry("quest", "A Quest", nil, { q = 5001, tier = 2 }); seen.quest = SkaldCharDB.entries[#SkaldCharDB.entries].fl
  SkaldAPI.AddEntry("zone", "Some Land", "Some Land"); seen.zone = SkaldCharDB.entries[#SkaldCharDB.entries].fl
  SkaldAPI.AddEntry("death", "Some Land", "Some Land"); seen.death = SkaldCharDB.entries[#SkaldCharDB.entries].fl
  return seen
end
local P = ns.LOCALES.enUS.phrases
local ok, bad = true, {}
-- a level of the voice is told from the lines of the race followed by the common ones
local function leads(list, base) if type(list) ~= "table" or #list ~= #base + #P.tone_kin_level then return false end for i = 1, #base do if list[i] ~= base[i] then return false end end return true end
for _, race in ipairs({ "Draenei", "BloodElf" }) do
  local s = flavors(race)
  if not leads(s.level, P["race_" .. race .. "_kinLevel"]) then ok = false; bad[#bad + 1] = race .. " level" end
  for _, kind in ipairs({ "quest", "zone", "death" }) do
    if s[kind] ~= "race_" .. race .. "_" .. kind then ok = false; bad[#bad + 1] = race .. " " .. kind .. "=" .. tostring(s[kind]) end
  end
end
math.random = draw
RES = ok and "ok" or table.concat(bad, " ; ")`,
});

// The Anniversary client is the Burning Crusade. What it has that Forever and the first Azeroth do not: a profession (Jewelcrafting),
// a level cap of seventy, and mounts known only through the companions of the game (no mount journal, no NEW_MOUNT_ADDED).
run('Jewelcrafting: the skill line and the names of three languages find it, each language has its lines for it, its page is written once, and it does not ask for a picture that does not exist', {
  pre: `${SAVED('{}', 'skills = { cooking = 0 }, skillsInit = true')}
function GetProfessions() return 1, 2 end
function GetProfessionInfo(i) if i == 1 then return "Cooking", nil, 1, nil, nil, nil, 185 end return "Jewelcrafting", nil, 1, nil, nil, nil, 755 end`,
  body: `local byLine = SkaldAPI.ProfessionKey(755, nil)
local byName = SkaldAPI.ProfessionKey(nil, "Joalheria") == "jewelcrafting" and SkaldAPI.ProfessionKey(nil, "Joaillerie") == "jewelcrafting" and SkaldAPI.ProfessionKey(nil, "Jewelcrafting 150") == "jewelcrafting"
local pools = true
for _, loc in ipairs({ "enUS", "ptBR", "frFR", "esES", "esMX", "deDE" }) do local P = ns.LOCALES[loc].phrases.profession_jewelcrafting; if type(P) ~= "table" or #P < 8 then pools = false end end
fire("SKILL_LINES_CHANGED"); runTimers()
local page, n = nil, 0
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "profession" and e.pf == "jewelcrafting" then page = e; n = n + 1 end end
fire("SKILL_LINES_CHANGED"); runTimers()
local again = 0
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "profession" and e.pf == "jewelcrafting" then again = again + 1 end end
local text = page and SkaldAPI.Render(page) or ""
local icon = page and SkaldAPI.EventIconPath("profession", page) or ""
local plain = SkaldAPI.EventIconPath("profession", { pf = "inscription" })   -- a profession with no picture of its own: the general one, never a missing file
RES = (byLine == "jewelcrafting" and byName and pools and n == 1 and again == 1 and text:find("Jewelcrafting", 1, true) and icon:find("pf_jewelcrafting", 1, true) and plain:find("ev_profession", 1, true)) and "ok"
  or ("line=" .. tostring(byLine) .. " names=" .. tostring(byName) .. " pools=" .. tostring(pools) .. " pages=" .. n .. "/" .. again .. " icon=" .. icon .. " text=" .. text)`,
});

run('the level cap: with the cap at seventy there is a goal for level 70, sixty is no longer the top of the world (the goal and the end of the Saga say so), and with the cap at sixty nothing changes', {
  pre: `CAP = 60
function GetMaxPlayerLevel() return CAP end`,
  body: `local _, all60 = ns.GoalScore()
local name60 = ns.GoalName("level60")
CAP = 70
local _, all70 = ns.GoalScore()
local name60b = ns.GoalName("level60")
local has70 = ns.GoalName("level70") ~= "level70"
local function ending(level)
  function UnitLevel() return level end
  local text, seen = "", {}
  for k = 0, 119 do
    SkaldCharDB.stats.first = 1700000000 + k * 123457 + k * k * 31   -- many different first dates: the telling is picked by the first date
    local chapters = ns.BuildSaga()
    local last = chapters[#chapters]
    text = text .. " " .. (last and last.text or "")
  end
  return text
end
local at65 = ending(65)
local at70 = ending(70)
CAP = 60
local at60 = ending(60)
local noTop = not at65:lower():find("top of the world", 1, true)
local sevenNotSixty = at70:find("70", 1, true) and not at70:lower():find("sixty", 1, true)
local oldTop = at60:lower():find("top of the world", 1, true)
local pools = true
for _, loc in ipairs({ "enUS", "ptBR", "frFR", "esES", "esMX", "deDE" }) do
  for _, ph in ipairs(ns.SagaTexts[loc].POOLS.epilogueTop) do
    local low = ph:lower()
    if low:find("sixty", 1, true) or low:find("sessenta", 1, true) or low:find("soixante", 1, true) then pools = false end
  end
end
RES = (all70 == all60 + 100 and name60 == "At the Top of the World" and name60b ~= name60 and has70 and noTop and sevenNotSixty and oldTop and pools) and "ok"
  or ("all " .. all60 .. "/" .. all70 .. " name60=" .. name60 .. "/" .. name60b .. " has70=" .. tostring(has70) .. " noTop=" .. tostring(noTop) .. " seven=" .. tostring(sevenNotSixty) .. " oldTop=" .. tostring(oldTop) .. " pools=" .. tostring(pools))`,
});

run('mounts of the Burning Crusade (no mount journal): they are counted from the companions of the game, the collection goals are listed, the mounts already known write no page and a mount learned writes one, once', {
  pre: `MOUNTS = { { 100, "Brown Horse", 458 }, { 101, "Gray Ram", 6896 } }
function GetNumCompanions(kind) if kind == "MOUNT" then return #MOUNTS end return 0 end
function GetCompanionInfo(kind, i) local m = kind == "MOUNT" and MOUNTS[i]; if m then return m[1], m[2], m[3], "icon", false, 1 end end`,
  body: `local c = SkaldAPI.Collections()
local ready = c.mountsReady and c.petsReady and c.mounts == 2
local before = count("mount")
MOUNTS[3] = { 102, "Black Stallion", 470 }
fire("COMPANION_LEARNED"); runTimers(); runTimers()
fire("COMPANION_LEARNED"); runTimers(); runTimers()
local page
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "mount" then page = e end end
local text = page and SkaldAPI.Render(page) or ""
RES = (ready and before == 0 and count("mount") == 1 and text:find("Black Stallion", 1, true) and SkaldCharDB.mountSpells and SkaldCharDB.mountSpells[470]) and "ok"
  or ("ready=" .. tostring(ready) .. " before=" .. before .. " pages=" .. count("mount") .. " text=" .. text)`,
});

// /skald probe lore: a developer tool for the day Forever opens. The texts of the game (what a quest says, what a talk and a creature
// say, a book) are kept with who told them and where, to write the lines of a race and a land from what the game itself says.
const LORE_STUBS = `QT, QX, QO = "Sky Anchors", "The elders spoke of the anchors that hold the isle.", "Mend three anchors."
function GetTitleText() return QT end
function GetQuestText() return QX end
function GetObjectiveText() return QO end
function GetProgressText() return "Have you mended them yet?" end
function GetRewardText() return "Well done, windshaper." end
function GetGossipText() return "The wind is silent here." end
function GetQuestID() return 5001 end
function UnitName(u) if u == "npc" then return "Elder Zephyr" end return "Tester" end
function GetSubZoneText() return "The Landing" end
function ItemTextGetText() return "A page from an old log." end
function ItemTextGetItem() return "Weathered Log" end`;

const LORE_SECRET = `SECRET = {}
function issecretvalue(v) return SECRET[v] == true end
function errorsSaid() return #(SkaldDB.errors or {}) end`;

run('/skald probe lore keeps what the game tells (a quest offered, asked about and handed in, a talk, a creature, a book) once each, with who and where, and nothing when it is off', {
  pre: LORE_STUBS,
  body: `SlashCmdList.SKALD("probe lore")
fire("QUEST_DETAIL"); fire("QUEST_PROGRESS"); fire("QUEST_COMPLETE"); fire("GOSSIP_SHOW")
fire("CHAT_MSG_MONSTER_SAY", "Hold fast, children of the wind.", "Elder Zephyr"); fire("ITEM_TEXT_READY")
fire("QUEST_DETAIL"); fire("GOSSIP_SHOW")   -- the same again: not kept twice
local log = SkaldDB.loreProbe
local kinds = {}
for _, r in ipairs(log.items) do kinds[r.k] = (kinds[r.k] or 0) + 1 end
local f = log.items[1]
local keptOn = #log.items
SlashCmdList.SKALD("probe lore off")
fire("QUEST_DETAIL"); QT = "Another"; fire("QUEST_DETAIL")
RES = (keptOn == 6 and #log.items == 6 and SkaldDB.probeLore == nil and kinds.detail == 1 and kinds.progress == 1 and kinds.complete == 1 and kinds.gossip == 1 and kinds.say == 1 and kinds.book == 1
  and f.title == "Sky Anchors" and f.text:find("anchors that hold", 1, true) and f.n == "Elder Zephyr" and f.obj == "Mend three anchors." and f.q == 5001 and f.z and f.sz == "The Landing"
  and log.meta and log.meta.race) and "ok"
  or ("kept " .. keptOn .. " then " .. #log.items .. " probeLore=" .. tostring(SkaldDB.probeLore) .. " first=" .. tostring(f and f.title))`,
});

run('/skald probe lore leaves out the text the client withholds, stops at its limit and says so once, lists what it holds, and clear erases it', {
  pre: LORE_SECRET + '\n' + LORE_STUBS,
  body: `SlashCmdList.SKALD("probe lore")
SECRET["Hidden words"] = true; QT = "Hidden"; QX = "Hidden words"; fire("QUEST_DETAIL")
local hidden = SkaldDB.loreProbe.items[1]
for i = 1, 810 do QT = "T" .. i; QX = "X" .. i; fire("QUEST_DETAIL") end
local n = #SkaldDB.loreProbe.items
local said = 0
for _, line in ipairs(print_out) do if line:find("800", 1, true) then said = said + 1 end end
print_out = {}
SlashCmdList.SKALD("probe lore list")
local listed = table.concat(print_out, " ")
SlashCmdList.SKALD("probe lore clear")
RES = (hidden.text == nil and hidden.title == "Hidden" and n == 800 and said == 1 and listed:find("800", 1, true) and SkaldDB.loreProbe == nil and errorsSaid() == 0) and "ok"
  or ("hidden text=" .. tostring(hidden.text) .. " n=" .. n .. " said=" .. said .. " listed=" .. listed .. " after clear=" .. tostring(SkaldDB.loreProbe))`,
});

// the tool that turns the saved variables into text to read
{
  let okTool = false, why = '';
  try {
    const { toMarkdown } = require('./lore_extract');
    const sample = 'SkaldDB = { ["loreProbe"] = { ["meta"] = { ["race"] = "Skyborne", ["class"] = "MAGE", ["faction"] = "Alliance", ["locale"] = "enUS", ["build"] = "1.60.1.70374" }, ["items"] = { { ["k"] = "detail", ["t"] = 1, ["z"] = "Zephras Isle", ["sz"] = "The Landing", ["n"] = "Elder Zephyr", ["title"] = "Sky Anchors", ["text"] = "The anchors fail.", ["obj"] = "Mend three anchors.", ["q"] = 5001 }, { ["k"] = "say", ["t"] = 2, ["z"] = "Zephras Isle", ["n"] = "Windcaller", ["text"] = "Hold fast." } } } }';
    const md = toMarkdown(sample);
    okTool = ['Skyborne', 'Zephras Isle', 'Elder Zephyr', 'Sky Anchors', 'The anchors fail.', 'Mend three anchors.', 'Windcaller', 'Hold fast.'].every(w => md.includes(w));
    if (!okTool) why = md.slice(0, 200);
  } catch (e) { why = e.message; }
  if (okTool) console.log('  ok    the lore tool turns the saved variables into text to read');
  else { failed++; console.log('  FAIL  the lore tool: ' + why); }
}

run('/skatlas debug with the map shut does not fail: it arms itself and says what to do', {
  body: `print_out = {}
SlashCmdList.SKALDATLAS("debug")
local said = table.concat(print_out, " ")
RES = (said:find("armed", 1, true) and not said:find("error", 1, true) and (SkaldDB.errors == nil)) and "ok" or ("said: " .. said)`,
});

// Seen in the Anniversary client with the RestedXP Guides on the same map: the tooltip of a marker of the diary showed, the marker did
// not. The frames of the map sit at level 2000 and over (the layers of the picture, the pins of the game); with none of the game's
// small pins to go by the diary put its markers at 603, under the layers, where they are hit by the mouse and never seen.
// Asked by a player on CurseForge: a pin of the diary on the same NPC as a delivery quest hid where to go.
run('the markers of the diary give way to a marker of the game or of another addon under them: faded by default, hidden or kept as chosen', {
  body: `local A = SkaldAPI.AtlasPure
local function pin(x, y)
  local p = { shown = true, alpha = 1 }
  function p:GetCenter() return x, y end
  function p:GetEffectiveScale() return 1 end
  function p:GetWidth() return 24 end
  function p:Show() self.shown = true end
  function p:Hide() self.shown = false end
  function p:SetAlpha(a) self.alpha = a end
  return p
end
local function other(x, y, w, mouse, kids)
  local o = {}
  function o:GetCenter() return x, y end
  function o:GetEffectiveScale() return 1 end
  function o:GetWidth() return w end
  function o:IsShown() return true end
  function o:IsMouseEnabled() return mouse end
  function o:GetChildren() if kids then return table.unpack(kids) end end
  return o
end
-- a quest marker of the game at 100,100; a HereBeDragons holder (1 px, its 20 px icon takes the mouse) at 300,300;
-- the map picture (wide) and a small frame that ignores the mouse are not markers
local icon = other(300, 300, 20, true)
local canvas = { GetChildren = function() return other(100, 100, 24, true), other(300, 300, 1, false, { icon }), other(0, 0, 1000, true), other(500, 500, 24, false) end }
local others = A.OtherMarkers(canvas)
local found = #others == 2
local on, near, away = pin(104, 98), pin(296, 303), pin(200, 200)
local list = { on, near, away }
local faded = A.GiveWay(list, others, "fade") == 2 and on.alpha < 0.3 and near.alpha < 0.3 and on.shown and away.alpha > 0.3 and on.restAlpha
local hidden = A.GiveWay(list, others, "hide") == 2 and not on.shown and not near.shown and away.shown
local kept = A.GiveWay(list, others, "off") == 0 and on.shown and near.shown and on.alpha > 0.3 and on.restAlpha == nil
local default = A.YieldMode() == "fade"
SkaldAtlasDB.yield = "hide"; local chosen = A.YieldMode() == "hide"; SkaldAtlasDB.yield = nil
A.Refresh()
RES = (found and faded and hidden and kept and default and chosen and SkaldDB.errors == nil) and "ok"
  or ("found=" .. #others .. " faded=" .. tostring(faded) .. " hidden=" .. tostring(hidden) .. " kept=" .. tostring(kept) .. " default=" .. tostring(default) .. " chosen=" .. tostring(chosen))`,
});

run('the markers of the diary are above the layers of the map and under its small pins', {
  body: `local PinLevel = SkaldAPI.AtlasPure.PinLevel
local function child(level, width, mouse) return { GetFrameLevel = function() return level end, GetWidth = function() return width end,
  IsMouseEnabled = function() return mouse end, IsShown = function() return true end } end
local function canvasOf(list) return { GetFrameLevel = function() return 3 end, GetChildren = function() return table.unpack(list) end } end
local bad = {}
local function expect(name, list, lo, hi)
  local got = PinLevel(canvasOf(list))
  if got < lo or got > hi then bad[#bad + 1] = name .. ": " .. got .. " (wanted " .. lo .. ".." .. hi .. ")" end
end
-- layers as wide as the map at 2000..2006 and no small pin: above all of them
expect("layers only", { child(2000, 1002, false), child(2003, 1002, true), child(2006, 1002, false) }, 2007, 2200)
-- small pins of the game at 2003 over a layer at 2000: between the layer and the pins
expect("layer and pins", { child(2000, 1002, false), child(2003, 30, true), child(2005, 24, true) }, 2001, 2002)
-- the pins sit on the layer's own level: just over it
expect("pin on the layer", { child(2000, 1002, false), child(2000, 30, true) }, 2001, 2001)
-- a long line of another addon over the pins does not lift the markers over the game's pins
expect("a line above", { child(2000, 1002, false), child(2003, 30, true), child(2010, 400, true) }, 2001, 2002)
-- nothing on the map: well above the base, as before
expect("empty", {}, 600, 700)
RES = #bad == 0 and "ok" or table.concat(bad, " ; ")`,
});

// Seen in the game: a word typed after /skald probe that no probe knew (list, lorelist...) turned the old calibration probe on and said so.
run('/skald probe with a word no probe knows does not turn the calibration probe on: it says what the probes are; the plain command and off still work', {
  body: `SlashCmdList.SKALD("probe list")
local typo = SkaldDB.probe
local said = table.concat(print_out, " ")
SlashCmdList.SKALD("probe lorelist")
local typo2 = SkaldDB.probe
SlashCmdList.SKALD("probe")
local on = SkaldDB.probe
SlashCmdList.SKALD("probe off")
local off = SkaldDB.probe
RES = (not typo and not typo2 and on == true and not off and said:find("probe lore", 1, true)) and "ok"
  or ("typo=" .. tostring(typo) .. "/" .. tostring(typo2) .. " on=" .. tostring(on) .. " off=" .. tostring(off) .. " said=" .. said)`,
});

run('a pet on loan is not a companion', {
  pre: `function UnitExists(u) return u == "pet" end
function UnitName(u) if u == "pet" then return "Loaner" end return "Tester" end
function UnitCreatureFamily() return "Bear" end
function GetPetTimeRemaining() return 900000 end`,
  body: `fire("UNIT_PET", "player"); runTimers()
RES = (count("tame") == 0 and next(SkaldCharDB.pets or {}) == nil) and "ok" or "the loaned pet was written"`,
});

run('a renamed pet keeps its record (no second companion)', {
  pre: `PETNAME = "Rex"
function UnitLevel(u) if u == "pet" then return 5 end return 8 end
function UnitExists(u) return u == "pet" end
function UnitName(u) if u == "pet" then return PETNAME end return "Tester" end
function UnitCreatureFamily() return "Wolf" end`,
  body: `fire("UNIT_PET", "player"); runTimers()
local first = count("tame")
PETNAME = "Rexy"; fire("UNIT_NAME_UPDATE", "pet"); runTimers()
local n = 0 for _ in pairs(SkaldCharDB.pets) do n = n + 1 end
RES = (first == 1 and count("tame") == 1 and n == 1 and SkaldCharDB.pets.Rexy) and "ok" or ("pets: " .. n .. ", pages: " .. count("tame"))`,
});

run('when no pet is out the Pets tab says so', {
  pre: SAVED('{}', 'pets = { Rex = { t = 1, fam = "Wolf", lv = 5 } }, petNow = "Rex"'),
  body: `local pb = btn(ns.LOCALES.enUS.TAB_PETS)
pb._OnClick(pb)
local said = false
for _, fs in ipairs(FONTS) do if rawget(fs, "_text") == ns.LOCALES.enUS.PETS_NONE_NOW then said = true end end
RES = (said and SkaldCharDB.petNow == nil) and "ok" or "the tab still shows a pet that is gone"`,
});

run('the Pets tab with no companion says it once, on the right page', {
  pre: SAVED('{}', 'pets = {}'),
  body: `local pb = btn(ns.LOCALES.enUS.TAB_PETS)
pb._OnClick(pb)
local hint, dup = false, false
for _, fs in ipairs(FONTS) do
  local t = rawget(fs, "_text")
  if t == ns.LOCALES.enUS.PETS_NONE then hint = true end
  if t == ns.LOCALES.enUS.PETS_NONE_NOW then dup = true end
end
RES = (hint and not dup) and "ok" or "the empty Pets tab repeats itself"`,
});

run('the reminder on returning shows where the last visit ended', {
  pre: SAVED('{}', 'resume = { t = 1, zone = "Darkshore", level = 12, quests = { "A Lost Boot" }, next = "Skin the wolves" }'),
  body: `NOW = NOW + 7200
SkaldCharDB.resume.t = NOW - 7200
fire("PLAYER_LOGIN"); runTimers(); runTimers(); finishStartup()
local card = _G.SkaldResume
local text = {}
if card then for _, p in ipairs(card.parts) do text[#text+1] = tostring(rawget(p, "_text")) end end
local all = table.concat(text, " ")
RES = (all:find("A Lost Boot", 1, true) and all:find("Skin the wolves", 1, true)) and "ok" or ("card: " .. all)`,
});

run('clicking the reminder opens the book at the newest day, not at the tab used last', {
  pre: SAVED('{}', 'resume = { t = 1, zone = "Darkshore", level = 12, quests = {}, next = "x" }'),
  body: `local pb = btn(ns.LOCALES.enUS.TAB_PETS)
pb._OnClick(pb)
local before = SkaldFrame:GetView()
NOW = NOW + 7200
SkaldCharDB.resume.t = NOW - 7200
fire("PLAYER_LOGIN"); runTimers(); runTimers(); finishStartup()
local card = _G.SkaldResume
card._OnMouseUp(card, "LeftButton")
RES = (before ~= "book" and SkaldFrame:GetView() == "book" and SkaldFrame:IsShown()) and "ok" or ("view before: " .. tostring(before) .. ", after: " .. tostring(SkaldFrame:GetView()))`,
});

run('clicking the notice of a new page opens the book at that page', {
  pre: SAVED(`{ { t = 1792000000, kind = "level", arg = 5, zone = "Elwynn Forest", idx = 1 } }`),
  body: `local pb = btn(ns.LOCALES.enUS.TAB_PETS)
pb._OnClick(pb)
SkaldFrame:Hide()
fire("PLAYER_LEVEL_UP", 6)
local toast = _G.SkaldToast
toast._OnMouseUp(toast, "LeftButton")
RES = (toast.entry ~= nil and SkaldFrame:GetView() == "book" and SkaldFrame:IsShown()) and "ok" or ("entry " .. tostring(toast.entry) .. ", view " .. tostring(SkaldFrame:GetView()))`,
});

run('the notices stand at the top unless the player chose another place', {
  body: `ns.PreviewNotice()
local toast = _G.SkaldToast
local top = rawget(toast, "_pt") or {}
SkaldDB.toastAnchor = "left"
ns.PlaceNotice(toast, 0)
local left = rawget(toast, "_pt") or {}
SkaldDB.toastAnchor = "bottom"
ns.PlaceNotice(toast, 0)
local bottom = rawget(toast, "_pt") or {}
RES = (top[1] == "TOP" and left[1] == "LEFT" and bottom[1] == "BOTTOM") and "ok" or ("anchors: " .. tostring(top[1]) .. " " .. tostring(left[1]) .. " " .. tostring(bottom[1]))`,
});

run('the notices stand where the player put them', {
  body: `SkaldDB.toastPos = { 120, 340 }
ns.PreviewNotice()
local toast = _G.SkaldToast
local pt = rawget(toast, "_pt") or {}
RES = (pt[1] == "BOTTOMLEFT" and pt[4] == 120 and pt[5] == 340 and toast.entry.sample) and "ok" or ("anchor: " .. tostring(pt[1]) .. " " .. tostring(pt[4]) .. " " .. tostring(pt[5]))`,
});

run('the first lessons of the hunter are told as a class milestone, in each language', {
  body: `local C = ns.CURATED[6064]
local e = { kind = "quest", q = 6064, arg = "Taming the Beast", tier = C and C.tier, idx = 1, t = NOW }
local text = SkaldAPI.Render(e)
local seen, same = {}, 0
for _, id in ipairs({ 6061, 6062, 6063, 6064, 6082, 6083, 6084, 6085, 6087, 6088, 6101, 6102 }) do
  local c = ns.CURATED[id]
  if not (c and c.tier == 3 and c.text.enUS and c.text.ptBR and c.text.frFR) then same = -99 end
  if c then
    if seen[c.text.enUS] then same = same + 1 end
    seen[c.text.enUS] = true
  end
end
RES = (C and C.tier == 3 and text:find("Taming the Beast", 1, true) and same == 0) and "ok" or ("text: " .. text .. " repeated=" .. same)`,
});

run('an old page of a hand-picked quest gets the rarity picked for it', {
  pre: SAVED(`{ { t = 1792000000, kind = "quest", q = 6064, arg = "Taming the Beast", tier = 2, zone = "Dun Morogh", idx = 1 } }`),
  body: `runTimers(); runTimers()
RES = SkaldCharDB.entries[1].tier == 3 and "ok" or ("tier " .. tostring(SkaldCharDB.entries[1].tier))`,
});

run('the family on a pet page follows the record of the pet', {
  pre: SAVED(`{ { t = 1792000000, kind = "tame", arg = "Rex", fam = "Lobo", zone = "x", idx = 1 } }`, 'pets = { Rex = { t = 1, fam = "Wolf", lv = 5 } }'),
  body: `local text = SkaldAPI.Render(SkaldCharDB.entries[1])
RES = (text:find("Wolf", 1, true) and not text:find("Lobo", 1, true)) and "ok" or ("text: " .. text)`,
});

run('an old separate Skald Atlas keeps the built-in map out of the way', {
  pre: `function IsAddOnLoaded(n) return n == "SkaldAtlas" end`,
  body: `RES = (btn("Atlas") == nil) and "ok" or "the map tab is drawn twice"`,
});

run('the small replacement Atlas lets Skald take over', {
  pre: `function IsAddOnLoaded(n) return n == "SkaldAtlas" end
SkaldAtlasStub = true`,
  body: `RES = (btn("Atlas") ~= nil) and "ok" or "the map tab is missing"`,
});

run('saved positions are shortened to four decimals', {
  pre: SAVED(`{ { t = 1792000000, kind = "zone", arg = "x", zone = "x", m = 1439, x = 0.123456789012, y = 0.987654321098, idx = 1 } }`),
  body: `local e = SkaldCharDB.entries[1]
RES = (e.x == 0.1235 and e.y == 0.9877) and "ok" or ("x=" .. tostring(e.x) .. " y=" .. tostring(e.y))`,
});

const THREE_DAYS = SAVED(`{
  { t = 1792000000, kind = "quest", arg = "One", zone = "Darkshore", zm = 1439, m = 1439, x = 0.4, y = 0.4, idx = 1, tier = 1 },
  { t = 1792090000, kind = "quest", arg = "Two", zone = "Darkshore", zm = 1439, m = 1439, x = 0.5, y = 0.5, idx = 1, tier = 1 },
  { t = 1792180000, kind = "death", arg = "Darkshore", zone = "Darkshore", zm = 1439, m = 1439, x = 0.6, y = 0.6, idx = 1 },
}`);

run('a map marker clicked with the book shut opens the page asked for, not the newest day (the game runs OnShow when a shut book is shown)', {
  pre: THREE_DAYS,
  body: `__FIRE_ONSHOW = true
SkaldCharDB.entries[1].arg = "Zxqv Marker"
ns.layoutRev = (ns.layoutRev or 0) + 1
SkaldFrame:Hide()
local e = SkaldCharDB.entries[1]
local opened = SkaldAPI.OpenEntry(e)
local function seen(word)
  for _, fs in ipairs(FONTS) do local t = rawget(fs, "_text"); if t and tostring(t):find(word, 1, true) then return true end end
  return false
end
RES = (opened == true and SkaldFrame:IsShown() and seen("Zxqv Marker")) and "ok" or ("opened " .. tostring(opened) .. " shown " .. tostring(SkaldFrame:IsShown()) .. " seen " .. tostring(seen("Zxqv Marker")))`,
});

run('a trade page has the picture of its trade on the map pin; a trade without one, the generic trade icon; other pages keep their glyph', {
  body: `local G = SkaldAPI.AtlasPure.PinGlyph
local base = "Interface\\\\AddOns\\\\Skald\\\\Textures\\\\"
local a = G({ kind = "profession", arg = "Alchemy", pf = "alchemy" })
local m = G({ kind = "skill", arg = "Mining 75", pf = "mining" })
local x = G({ kind = "profession", arg = "Unknown", pf = "nothing" })
local q = G({ kind = "quest" })
RES = (a:find("pf_alchemy", 1, true) and m:find("pf_mining", 1, true) and x:find("ev_profession", 1, true) and q:find("ev_quest", 1, true)) and "ok"
  or (a .. " | " .. m .. " | " .. x .. " | " .. q)`,
});

run('each click of a map marker with several pages goes to the next one, round and round, and the tooltip starts at the page the click opens', {
  body: `local O = SkaldAPI.AtlasPure.PinOrder
local a, b, c = { id = "a" }, { id = "b" }, { id = "c" }
local entries = { a, b, c }
local function ids(list) local s = "" for _, e in ipairs(list) do s = s .. e.id end return s end
-- the picture is b: b, then the newest of the others (c, a)
local seq = { ids(O(b, entries, 1)), ids(O(b, entries, 2)), ids(O(b, entries, 3)), ids(O(b, entries, 4)), ids(O(b, entries, nil)) }
local alone = ids(O(a, { a }, 7))
RES = (table.concat(seq, ",") == "bca,cab,abc,bca,bca" and alone == "a" and #O(nil, {}, 1) == 0) and "ok" or table.concat(seq, ",") .. " " .. alone`,
});

run('a click on a map marker goes to the page of its picture first, then the newest of the others', {
  body: `local T = SkaldAPI.AtlasPure.PinTargets
local a, b, c = { id = "a" }, { id = "b" }, { id = "c" }
local list = T(b, { a, b, c })
local alone = T(a, { a })
local none = T(nil, { a, c })
RES = (#list == 3 and list[1] == b and list[2] == c and list[3] == a and #alone == 1 and alone[1] == a
  and #none == 2 and none[1] == c and none[2] == a) and "ok" or ("order " .. tostring(list[1] and list[1].id) .. tostring(list[2] and list[2].id) .. tostring(list[3] and list[3].id))`,
});

run('a map pin can open the page of an entry in the book', {
  pre: THREE_DAYS,
  body: `local e = SkaldCharDB.entries[2]
local opened = SkaldAPI.OpenEntry(e)
local missing = SkaldAPI.OpenEntry({ kind = "zone", t = 1 })
RES = (opened == true and missing == false and SkaldFrame:IsShown()) and "ok" or ("opened: " .. tostring(opened) .. ", unknown entry: " .. tostring(missing))`,
});

run('a favourite memory keeps its note and the page tells it', {
  pre: THREE_DAYS,
  body: `local e = SkaldCharDB.entries[1]
SkaldAPI.ToggleFavorite(e)
local starred = e.fav
local fake = { editBox = { GetText = function() return "My first rare sword" end, SetText = function() end, HighlightText = function() end } }
StaticPopupDialogs.SKALD_FAVNOTE.OnAccept(fake, e)
SkaldAPI.OpenEntry(e)
local seen = false
for _, fs in ipairs(FONTS) do local t = rawget(fs, "_text"); if t and tostring(t):find("My first rare sword", 1, true) then seen = true end end
SkaldAPI.ToggleFavorite(e)
RES = (starred and e.fav == nil and e.favNote == nil and seen) and "ok" or ("starred " .. tostring(starred) .. ", note shown " .. tostring(seen) .. ", cleared " .. tostring(e.fav == nil and e.favNote == nil))`,
});

run('the map filters: this session, today, favourites only', {
  body: `local F = SkaldAPI.AtlasPure.MakeFilter
local sess = SkaldAPI.Session()
local a = { kind = "quest", tier = 1, t = NOW, ses = sess }
local b = { kind = "quest", tier = 1, t = NOW - 5 * 86400, ses = sess - 100 }
local c = { kind = "quest", tier = 1, t = NOW - 3600, ses = sess - 100, fav = true }
local all, session, today, fav = F(0, {}, "all", false), F(0, {}, "session", false), F(0, {}, "today", false), F(0, {}, "all", true)
local r = {
  all(a) and all(b) and all(c),
  session(a) and not session(b) and not session(c),
  today(a) and today(c) and not today(b),
  fav(c) and not fav(a),
}
RES = (r[1] and r[2] and r[3] and r[4]) and "ok" or ("all " .. tostring(r[1]) .. ", session " .. tostring(r[2]) .. ", today " .. tostring(r[3]) .. ", favourites " .. tostring(r[4]))`,
});

run('the Map tab says how many pages each choice of "when" holds', {
  pre: THREE_DAYS,
  body: `local mb = btn("Atlas")
mb._OnClick(mb)
local seen = {}
for _, fs in ipairs(FONTS) do local t = rawget(fs, "_text"); if t then seen[tostring(t)] = true end end
RES = (seen["All (3)"] and seen["This session (0)"] and seen["Today (0)"]) and "ok" or "the buttons do not show the counts"`,
});

run('the summary of a region counts what the diary holds there', {
  pre: SAVED(`{
  { t = 1792000000, kind = "quest", zone = "Darkshore", zm = 1439, idx = 1, tier = 1, arg = "a" },
  { t = 1792000100, kind = "quest", zone = "Darkshore", zm = 1439, idx = 1, tier = 1, arg = "b" },
  { t = 1792000200, kind = "death", zone = "Darkshore", zm = 1439, idx = 1, arg = "x" },
  { t = 1792000300, kind = "boss", zone = "Darkshore", zm = 1439, idx = 1, arg = "y" },
  { t = 1792000400, kind = "level", zone = "Darkshore", zm = 1439, idx = 1, arg = 12 },
  { t = 1792000500, kind = "loot", zone = "Darkshore", zm = 1439, idx = 1, arg = "z", fav = true },
  { t = 1792000600, kind = "quest", zone = "Elsewhere", zm = 999, idx = 1, tier = 1, arg = "c" },
}`) + `
function UnitLevel(u) return u == "player" and 12 or nil end   -- the character is at the level of its last level page: nothing is caught up`,
  body: `local z = SkaldAPI.RegionStats(SkaldAPI.ZoneIdOfMap(1439))
RES = (z and z.quest == 2 and z.death == 1 and z.boss == 1 and z.level == 1 and z.loot == 1 and z.fav == 1 and z.first == 1792000000)
  and "ok" or "counts are wrong"`,
});

run('with OpenMap zoomed in (the canvas scaled up) the markers keep their size on the screen and stay at their place; without it nothing changes', {
  body: `local A = SkaldAPI.AtlasPure
SkaldAtlasDB = SkaldAtlasDB or {}
table.insert(SkaldCharDB.entries, { kind = "quest", tier = 3, m = 1439, x = 0.25, y = 0.4, t = NOW, zone = "Darkshore", arg = "A", idx = 1 })
local canvasScale, stitched = 1, false
local canvas = CreateFrame("Frame", nil, UIParent)
canvas:SetSize(1000, 667)
canvas.GetScale = function() return canvasScale end
WorldMapFrame = { IsShown = function() return true end, GetMapID = function() return 1439 end, GetCanvas = function() return canvas end,
  GetCanvasScale = function() return canvasScale end }
A.Refresh()
local function first() local list, n = A.Pins() return n > 0 and list[1] or nil end
local plainScale, plainPin = A.PinScale(), first()
local plainSet = plainPin and plainPin:GetScale()
-- OpenMap is there, stitched, zoomed in 4 times: the marker takes a quarter of the scale
OpenMapAPI = { IsStitched = function() return stitched end }
stitched = true; canvasScale = 4
A.Refresh()
local p, zoomed = first(), A.PinScale()
local zoomedSet = p and p:GetScale()
canvasScale = 8; A.Rescale()
local deeper = p and p:GetScale()
stitched = false; canvasScale = 1
A.Refresh()
local back = first() and first():GetScale()
RES = (plainScale == 1 and plainSet == 1 and math.abs(zoomed - 0.25) < 1e-6 and zoomedSet == 0.25 and deeper == 0.125 and back == 1)
  and "ok" or ("plain " .. tostring(plainScale) .. "/" .. tostring(plainSet) .. " zoomed " .. tostring(zoomed) .. "/" .. tostring(zoomedSet) .. " deeper " .. tostring(deeper) .. " back " .. tostring(back))`,
});

const ATLAS_WHEEL_FIXTURE = `local A = SkaldAPI.AtlasPure
local W = A.Wheel
assert(type(W) == "table", "crowded-pin selector missing")
local canvas = CreateFrame("Frame", nil, UIParent)
canvas:SetSize(1000, 667)
local visible, mapID, zoom = true, 1439, 1
WorldMapFrame = {
  IsShown = function() return visible end, Hide = function() visible = false end,
  GetMapID = function() return mapID end, GetCanvas = function() return canvas end,
  GetCanvasScale = function() return zoom end,
}
SkaldAtlasDB.hidden, SkaldAtlasDB.minTier, SkaldAtlasDB.kinds, SkaldAtlasDB.range, SkaldAtlasDB.onlyFav = false, 0, {}, "all", false
local items = {}
local function setup(count)
  SkaldCharDB.entries = {}
  for i = 1, count do
    local e = { kind = i % 3 == 0 and "death" or "quest", tier = i == 2 and 5 or 1,
      m = 1439, x = 0.5 + (i % 3) * .001, y = .5, t = NOW - 1000 + i,
      zone = "Darkshore", arg = "Wheel event " .. i, idx = 1, fav = i % 4 == 0 or nil }
    if i == 4 then e.kind, e.pf = "profession", "alchemy" end
    if e.fav then e.favNote = "Personal note " .. i end
    SkaldCharDB.entries[i], items[i] = e, e
  end
  A.Refresh()
  local pins, n = A.Pins()
  assert(n == 1, "fixture should have one crowded pin")
  return pins[1]
end
local rendered = {}
SkaldAPI.Render = function(e) rendered[#rendered + 1] = e; return "Only " .. e.arg end
function GameTooltip:SetOwner(owner) self.owner, self.lines = owner, {} end
function GameTooltip:AddLine(text) table.insert(self.lines, text) end
function GameTooltip:Show() self.visible = true end
function GameTooltip:Hide() self.visible = false end`;

run('Atlas wheel: hover separates the memories, survives the gap and closes after leaving without changing saved data', {
  body: `${ATLAS_WHEEL_FIXTURE}
local pin = setup(19)
local function saved() return ns.Backup.Serialize({ SkaldDB, SkaldAtlasDB, SkaldCharDB }) end
local before = saved()
pin._OnEnter(pin)
assert(W.owner == pin and W.frame:IsShown() and #W.all == 19 and #W.groups == 3 and #W.buttons == 6, "wheel did not open by type")
assert(#rendered == 0, "group hover still renders a pile of phrases")
local category = W.buttons[1]
category._OnEnter(category)
assert(type(category.group) == "table" and category.count:GetText() == #category.group.entries, "category count missing")
assert(#rendered == 0, "category hover still renders a pile of phrases")
category._OnMouseUp(category, "LeftButton")
assert(W.group and W.group.key == "quest" and visible, "category click opened the book or the wrong type")
rendered = {}
local choice = W.buttons[1]
choice._OnEnter(choice)
assert(#rendered == 1 and rendered[1] == choice.entry, "hover renders more than the selected memory")
assert(choice.entries[1] == choice.entry and #choice.entries == 1, "choice still has a mixed tooltip")
assert(GameTooltip.owner == W.frame, "tooltip covers the neighbouring choices")
pin._OnLeave(pin)
W.frame._OnUpdate(W.frame, .5)
assert(W.owner == pin, "leaving the original pin closed the hovered choice")
choice._OnMouseUp(choice, "RightButton")
assert(W.owner == pin and visible, "right click opened a memory")
choice._OnLeave(choice)
W.frame._OnEnter(W.frame)
W.frame._OnUpdate(W.frame, .5)
assert(W.owner == pin, "the gap between choices closed the wheel")
W.frame._OnLeave(W.frame)
W.frame.IsMouseOver = function() return true end
W.frame._OnUpdate(W.frame, .4)
assert(W.owner == pin, "transparent part of the wheel is not traversable")
W.frame._OnLeave(W.frame)
W.frame.IsMouseOver = function() return false end
W.frame._OnUpdate(W.frame, .1)
assert(W.owner == pin, "wheel closes before the crossing delay")
W.frame._OnUpdate(W.frame, .3)
assert(W.owner == nil and not W.frame:IsShown() and not GameTooltip.visible, "wheel or tooltip left behind")
assert(pin:GetAlpha() == (SkaldAtlasDB.alpha or .75), "pin opacity not restored")
assert(rawget(W.buttons[1], "entry") == nil, "closed wheel retains a stale selection")
assert(rawget(W.buttons[1], "group") == nil, "closed wheel retains a stale category")
assert(saved() == before, "hover changed saved data or entry coordinates")
RES = "ok"`,
});

run('Atlas wheel: all pages remain reachable and a selected icon opens exactly its memory in the book', {
  body: `${ATLAS_WHEEL_FIXTURE}
local pin = setup(19)
pin._OnEnter(pin)
local seen, n = {}, 0
for _, group in ipairs(W.groups) do
  local category
  for _, b in ipairs(W.buttons) do if rawget(b,"group") == group then category = b end end
  assert(category, "category cannot be reached")
  category._OnMouseUp(category, "LeftButton")
  assert(W.group == group and visible, "type selection did not open its memories")
  for page = 1, math.ceil(#group.entries / W.limit) do
    assert(W.page == page, "navigation skipped a page")
    for index, b in ipairs(W.buttons) do
      if b:IsShown() then
        assert(not seen[b.entry], "an event appears twice across types or pages")
        seen[b.entry], n = true, n + 1
        assert(b.glyph._tex == A.PinGlyph(b.entry), "choice has another event's glyph")
        assert(b.star:IsShown() == (b.entry.fav and true or false), "choice lost its favourite star")
        assert(b.count:GetText() == date("%H:%M", b.entry.t), "memory time missing")
        assert(type(b.label:GetText()) == "string" and b.label:GetText() ~= "", "memory row is unnamed")
      end
    end
    if page < math.ceil(#group.entries / W.limit) then W.next._OnClick(W.next) end
  end
  W.hub._OnMouseUp(W.hub, "LeftButton")
  assert(W.group == nil and W.owner == pin, "back did not return to the types")
end
assert(n == 19, "some events cannot be selected")
for _, e in ipairs(items) do assert(seen[e], "missing event") end
W.buttons[1]._OnMouseUp(W.buttons[1], "LeftButton")
W.frame._OnMouseWheel(W.frame, -1)
assert(W.page == 2, "wheel scroll does not go forwards")
W.next._OnClick(W.next)
assert(W.page == 1, "next arrow does not wrap")
W.previous._OnClick(W.previous)
assert(W.page == 2, "previous arrow does not wrap")
W.frame._OnMouseWheel(W.frame, 1)
assert(W.page == 1, "wheel scroll does not go backwards")
local choice, opened = W.buttons[4], nil
local expected = choice.entry
local open = SkaldAPI.OpenEntry
SkaldAPI.OpenEntry = function(e) opened = e; return open(e) end
SkaldFrame:Hide(); __FIRE_ONSHOW = true
choice._OnMouseUp(choice, "LeftButton")
assert(opened == expected and not visible and SkaldFrame:IsShown(), "click did not open the selected memory")
assert(not W.owner and not W.frame:IsShown() and not GameTooltip.visible, "selection did not clean up the wheel")
local found = false
for _, fs in ipairs(FONTS) do
  local value = fs:GetText()
  if type(value) == "string" and value:find(expected.arg, 1, true) then found = true end
end
assert(found, "the book opened a different page")
RES = "ok"`,
});

run('Atlas wheel: viewport bounds and OpenMap zoom are respected, filters and map changes close stale choices, frames are reused', {
  body: `${ATLAS_WHEEL_FIXTURE}
local pin = setup(25)
zoom = 4
OpenMapAPI = { IsStitched = function() return true end }
canvas.GetEffectiveScale = function() return zoom end
canvas.GetLeft = function() return -200 / zoom end
canvas.GetTop = function() return 800 / zoom end
WorldMapFrame.ScrollContainer = {
  GetEffectiveScale = function() return 1 end, GetLeft = function() return 100 end, GetRight = function() return 700 end,
  GetTop = function() return 600 end, GetBottom = function() return 200 end,
}
for _, e in ipairs(items) do e.x, e.y = .075, .05 end
A.Refresh(); pin = A.Pins()[1]
pin._OnEnter(pin)
assert(W.frame:GetScale() == 1, "detached popup grows with the stitched map zoom")
local p = W.frame._pt
local x, y = -200 + p[4], 800 + p[5]
assert(x - W.size / 2 >= 100 and x + W.size / 2 <= 700, "wheel leaves the viewport horizontally")
assert(y - W.height / 2 >= 200 and y + W.height / 2 <= 600, "wheel leaves the viewport vertically")
local allocated = #frames
for i = 1, 40 do W.Close(); pin._OnEnter(pin) end
assert(#frames == allocated and #W.buttons == 6, "hover allocates an unbounded number of frames")
zoom = 8; A.Rescale()
assert(not W.owner and not W.frame:IsShown(), "zoom leaves stale choices open")
SkaldAtlasDB.minTier = 5; A.Refresh(); pin = A.Pins()[1]
pin._OnEnter(pin)
assert(not W.owner and #pin.entries == 1, "single filtered memory still opens a wheel")
SkaldAtlasDB.minTier = 0; A.Refresh(); pin = A.Pins()[1]
pin._OnEnter(pin); mapID = 12
W.frame._OnUpdate(W.frame, .01)
assert(not W.owner, "changing map keeps the old wheel")
mapID = 1439; pin._OnEnter(pin); visible = false
W.frame._OnUpdate(W.frame, .01)
assert(not W.owner, "closing the map keeps the wheel")
RES = "ok"`,
});

for (const locale of ['enUS', 'ptBR', 'frFR', 'esES', 'esMX', 'deDE']) run('Atlas wheel: localized controls and theme changes keep the selected group in ' + locale, {
  pre: `__locale = "${locale}"`,
  body: `${ATLAS_WHEEL_FIXTURE}
local pin = setup(3)
pin._OnEnter(pin)
local expected = ns.LOCALES[GetLocale()].ATLAS_WHEEL
assert(W.text == expected and ns.LOCALES.esMX.ATLAS_WHEEL == ns.LOCALES.esES.ATLAS_WHEEL, "wrong wheel locale")
for _, key in ipairs({ "COUNT", "SELECT", "SCROLL", "PREVIOUS", "NEXT", "RANGE", "COUNT_ONE", "TYPES", "SELECT_TYPE", "BACK", "CLOSE", "OTHER" }) do
  assert(type(expected[key]) == "string" and expected[key] ~= "", "missing wheel label")
end
assert(GameTooltip.lines[2] == string.format(expected.COUNT, 3) and W.frame.title:GetText() == expected.TYPES, "type chooser is not localized")
assert(W.frame._backdropColor[4] > .95, "map still shows through the chooser")
W.buttons[1]._OnMouseUp(W.buttons[1], "LeftButton")
local entry, page = W.buttons[1].entry, W.page
W.buttons[1]._OnEnter(W.buttons[1])
local background = W.frame._backdropColor[1]
ns.SetDarkMode(true)
assert(W.frame._backdropColor[1] ~= background, "chooser did not apply the dark palette")
ns.SetDarkMode(false)
assert(W.frame._backdropColor[1] == background, "chooser did not restore its original palette")
assert(W.owner == pin and W.buttons[1].entry == entry and W.page == page, "theme reset the wheel")
RES = "ok"`,
});

run('Atlas wheel: categories merge related kinds without dropping memories or changing their facts', {
  body: `${ATLAS_WHEEL_FIXTURE}
local list = {
  {kind="quest",tier=1}, {kind="skill",pf="alchemy"}, {kind="profession",pf="mining"},
  {kind="reunion"}, {kind="party"}, {kind="guild"}, {kind="guildleave",fav=true}, {kind="tame"}, {kind="unlisted"},
}
local before = ns.Backup.Serialize(list)
local groups = W.Groups(list)
local seen, total, keys = {}, 0, {}
for _, group in ipairs(groups) do
  keys[#keys+1] = group.key
  for _, entry in ipairs(group.entries) do
    assert(not seen[entry], "memory assigned to two categories")
    seen[entry], total = true, total + 1
  end
  if group.key == "profession" then assert(#group.entries == 2, "craft and skill are split") end
  if group.key == "guild" then assert(#group.entries == 2 and group.fav, "guild category lost a memory or favourite") end
  if group.key == "party" then assert(#group.entries == 2, "reunion and party are split") end
  if group.key == "other" then assert(group.entries[1] == list[9] and group.label == W.text.OTHER, "unknown kind disappeared") end
end
assert(total == #list and table.concat(keys,",") == "quest,guild,party,pet,profession,other", "category counts or order changed")
assert(ns.Backup.Serialize(list) == before, "categorizing changed diary facts")
RES = "ok"`,
});

run('Atlas wheel: types are paged, Back restores the type page, one type opens directly and Close does not reopen under the pointer', {
  body: `${ATLAS_WHEEL_FIXTURE}
local pin = setup(15)
local kinds = { "quest", "level", "milestone", "death", "boss", "dungeon", "zone", "mount", "guild", "party", "tame", "achievement", "profession", "unlisted", "quest" }
for i, entry in ipairs(items) do entry.kind = kinds[i] end
A.Refresh(); pin = A.Pins()[1]; pin._OnEnter(pin)
assert(not W.group and #W.groups == 14, "missing type categories")
local seen = {}
for page = 1, 3 do
  for _, b in ipairs(W.buttons) do
    if b:IsShown() then assert(not seen[b.group.key], "type repeats across pages"); seen[b.group.key] = true end
  end
  if page < 3 then W.next._OnClick(W.next) end
end
local total = 0; for _ in pairs(seen) do total = total + 1 end
assert(total == 14, "a type is unreachable")
local chosen = W.buttons[1].group
W.buttons[1]._OnMouseUp(W.buttons[1], "LeftButton")
assert(W.group == chosen and #W.entries == 1 and visible, "one-memory type opened the book before previewing")
W.frame._OnEnter(W.frame)
assert(GameTooltip.lines[2] == W.text.COUNT_ONE, "singular event count is wrong")
W.hub._OnMouseUp(W.hub, "LeftButton")
assert(not W.group and W.page == 3, "Back lost the type page")
local hide = W.frame.Hide
W.frame.Hide = function(self) hide(self); pin._OnEnter(pin) end
W.hub._OnMouseUp(W.hub, "LeftButton")
assert(not W.owner and not W.frame:IsShown(), "Close instantly reopens on the underlying pin")
W.frame.Hide = hide
pin._OnLeave(pin); pin._OnEnter(pin)
assert(W.owner == pin, "leaving and returning does not reopen the wheel")
W.Close()
pin = setup(2); pin._OnEnter(pin)
assert(W.group and W.group.key == "quest" and #W.entries == 2, "one type requires an unnecessary category click")
RES = "ok"`,
});

run('Atlas wheel: compact named rows fit the popup, redundant paging is hidden and the popup is outside the map overlay', {
  body: `${ATLAS_WHEEL_FIXTURE}
local pin = setup(19)
local create = CreateFrame
CreateFrame = function(kind, name, parent, ...)
  local f = create(kind, name, parent, ...)
  f.testParent = parent
  return f
end
pin._OnEnter(pin)
assert(W.frame.testParent == UIParent, "map overlay can still paint over the popup")
assert(W.height < 160, "three types still occupy a large panel")
assert(W.frame._pt[4] - W.size / 2 > pin.nx * canvas:GetWidth() + 11, "popup still covers its marker")
assert(not W.frame.pageText:IsShown() and not W.next:IsShown(), "one-page selector still has redundant navigation")
local bottom = 0
for _, row in ipairs(W.buttons) do
  if row:IsShown() then
    assert(row.label:GetText() == row.group.label and row.count:GetText() == #row.group.entries, "category name or count missing")
    local p = row._pt
    assert(p[1] == "TOPLEFT" and -p[5] >= bottom, "rows overlap instead of forming a list")
    bottom = -p[5] + row:GetHeight()
    assert(bottom < W.height, "row leaves the popup")
  end
end
W.buttons[1]._OnEnter(W.buttons[1])
assert(W.buttons[1].highlight:IsShown(), "hovered row is not highlighted")
W.buttons[1]._OnLeave(W.buttons[1])
assert(not W.buttons[1].highlight:IsShown(), "row highlight is left behind")
W.buttons[1]._OnMouseUp(W.buttons[1], "LeftButton")
assert(W.frame.pageText:IsShown() and W.next:IsShown(), "multi-page memories lost navigation")
RES = "ok"`,
});

run('a marker that holds a favourite carries the star', {
  body: `local cl = SkaldAPI.AtlasPure.Cluster({
  { kind = "quest", tier = 1, m = 1439, x = 0.5, y = 0.5, t = 1 },
  { kind = "quest", tier = 1, m = 1439, x = 0.5, y = 0.5, t = 2, fav = true },
}, 1439, 1000, 667, function() return true end)
RES = (#cl == 1 and cl[1].fav == true and #cl[1].entries == 2) and "ok" or "the star flag is missing"`,
});

run('map markers group the same pages as comparing every marker in turn', {
  body: `local PIN = 22
local function plain(entries, w, h)
  local clusters = {}
  for _, e in ipairs(entries) do
    local home
    for _, c in ipairs(clusters) do
      local dx, dy = (c.x - e.x) * w, (c.y - e.y) * h
      if dx * dx + dy * dy < PIN * PIN then home = c break end
    end
    if home then table.insert(home.entries, e) else table.insert(clusters, { x = e.x, y = e.y, entries = { e } }) end
  end
  return clusters
end
math.randomseed(11)
local list = {}
for i = 1, 600 do list[i] = { kind = "quest", tier = 1, m = 1439, x = math.random(), y = math.random(), t = i } end
local a = SkaldAPI.AtlasPure.Cluster(list, 1439, 1000, 667, function() return true end)
local b = plain(list, 1000, 667)
local same = #a == #b
if same then for i = 1, #a do if #a[i].entries ~= #b[i].entries or a[i].entries[1] ~= b[i].entries[1] then same = false break end end end
RES = same and "ok" or ("markers: " .. #a .. " against " .. #b)`,
});

run('an event nobody listens to does nothing', {
  body: `fire("SOME_EVENT_THAT_DOES_NOT_EXIST", 1, 2, 3)
RES = "ok"`,
});

run('an event that fails is reported once and the diary carries on', {
  body: `local printed = 0
local realPrint = print
print = function(...) printed = printed + 1 end
function GetZoneText() error("boom") end
fire("PLAYER_DEAD"); fire("PLAYER_DEAD")
print = realPrint
function GetZoneText() return "Elwynn Forest" end
fire("PLAYER_DEAD")
RES = (printed == 1 and SkaldDB.lastError ~= nil and count("death") >= 1) and "ok" or ("messages: " .. printed .. ", lastError: " .. tostring(SkaldDB.lastError) .. ", deaths: " .. count("death"))`,
});

run('/skald report lists the events seen and never seen, and the errors, without the character name', {
  body: `function GetZoneText() error("boom") end
fire("PLAYER_DEAD")
function GetZoneText() return "Elwynn Forest" end
local text = ns.BuildReport()
local ok = text:find("events seen:", 1, true) and text:find("PLAYER_DEAD=", 1, true) and text:find("events never seen:", 1, true)
  and text:find("BOSS_KILL", 1, true) and text:find("errors caught: 1", 1, true) and text:find("boom", 1, true)
  and not text:find("Tester", 1, true)
  and text:find("names player: UnitName=Aaaaaa", 1, true)
SlashCmdList["SKALD"]("report")
RES = (ok and ns.reportFrame and ns.reportFrame.edit) and "ok" or ("report: " .. text)`,
});

run('the guild probe reads the group twice and keeps only counts by what each call answered (same guild, other, unknown, the flag), never a name; with no group it says so', {
  pre: `function IsInGroup() return true end
function IsInRaid() return false end
local guilds = { player = "Our Guild", party1 = "Our Guild", party2 = "Other Guild", party3 = nil }
function GetGuildInfo(u) return guilds[u] end
function UnitExists(u) return u == "player" or u == "party1" or u == "party2" or u == "party3" end
function UnitIsUnit(a, b) return a == b end
function UnitIsInMyGuild(u) if u == "party1" then return true elseif u == "party2" then return false end return nil end`,
  body: `local p = ns.ProbeGuildGroup()
runTimers()
assert(#p.reads == 2, "two reads expected, got " .. #p.reads)
local r = p.reads[2]
assert(r.group == "party" and r.units == 3 and r.same == 1 and r.other == 1 and r.unknown == 1, "counts: " .. r.units .. "/" .. r.same .. "/" .. r.other .. "/" .. r.unknown)
assert(r.flagYes == 1 and r.flagNo == 1 and r.flagNil == 1, "flag counts")
local report = ns.BuildReport()
assert(report:find("guild group probe", 1, true) and report:find("same=1 other=1 unknown=1", 1, true), "the report has no probe lines")
for _, w in ipairs({ "Our Guild", "Other Guild" }) do
  local at = report:find(w, 1, true)
  if at then error("'" .. w .. "' leaked into the report: " .. report:sub(math.max(1, at - 60), at + 40):gsub("\\n", " | ")) end
end
-- no group
function IsInGroup() return false end
local q = ns.ProbeGuildGroup(); runTimers()
RES = (q.reads[1].group == "none" and q.reads[1].units == 0) and "ok" or "no group not told"`,
});

run('the comms probe sends on the channels that apply (the finder group too), keeps every attempt and the raw code, and shows what came back in the report without naming anyone', {
  body: `local sent = {}
Enum = { SendAddonMessageResult = { Success = 0, AddonMessageThrottle = 3 } }
C_ChatInfo = { RegisterAddonMessagePrefix = function() return true end,
  SendAddonMessage = function(prefix, text, channel, target) sent[#sent + 1] = channel; fire("CHAT_MSG_ADDON", prefix, text, channel, "Tester") return 0 end }
function IsInGroup() return true end; function IsInRaid() return false end; function IsInGuild() return false end
SlashCmdList["SKALD"]("probe comms Amigo")
runTimers()
local text = ns.BuildReport()
RES = (#sent == 3 and sent[1] == "WHISPER" and sent[2] == "INSTANCE_CHAT" and sent[3] == "PARTY" and #SkaldDB.commsLog == 3
  and text:find("register ok true", 1, true) and text:find("WHISPER ok 0 (Success)", 1, true) and text:find("result codes: AddonMessageThrottle=3, Success=0", 1, true)
  and text:find("comms heard: 3", 1, true) and text:find("WHISPER <- Aaaaaa", 1, true) and not text:find("Tester", 1, true)) and "ok" or ("sent " .. #sent .. " " .. text)`,
});

run('the comms prefix is registered at the login, a Skald message is logged without any probe (place, fight, boss), other prefixes are ignored and the log is capped', {
  pre: `__registered = 0
C_ChatInfo = { RegisterAddonMessagePrefix = function(p) if p == "SKALD1" then __registered = __registered + 1 end return true end, SendAddonMessage = function() return 0 end }`,
  body: `local before = #(SkaldDB.commsLog or {})
fire("CHAT_MSG_ADDON", "OTHER", "x", "GUILD", "Someone-Realm")
function InCombatLockdown() return true end
ns.encounter = { id = 1, name = "Boss", at = time() }
fire("CHAT_MSG_ADDON", "SKALD1", "hello", "GUILD", "Amigo-Realm")
local first = SkaldDB.commsLog[1] and SkaldDB.commsLog[1].line or ""
for i = 1, 30 do fire("CHAT_MSG_ADDON", "SKALD1", "m" .. i, "PARTY", "Amigo-Realm") end
local text = ns.BuildReport()
RES = (__registered >= 1 and SkaldDB.commsReg == "ok true" and before == 0 and first:find("GUILD <- Aaaaa-Aaaaa", 1, true)
  and first:find("combat=yes boss=yes", 1, true) and #SkaldDB.commsLog == 20 and not text:find("Amigo", 1, true) and not text:find("Someone", 1, true)) and "ok"
  or ("registered " .. __registered .. " reg " .. tostring(SkaldDB.commsReg) .. " log " .. #SkaldDB.commsLog .. " first " .. first)`,
});

const DUNGEON = `function IsInInstance() return true, "party" end
function GetInstanceInfo() return "The Deadmines", "party", 1, "", 5, 0, false, 36 end`;
const BOSSES = `local function boss(name) fire("BOSS_KILL", 1, name); runTimers() end
local function last() for i = #SkaldCharDB.entries, 1, -1 do if SkaldCharDB.entries[i].kind ~= "goal" then return SkaldCharDB.entries[i] end end end`;

run('a boss after falls in the same dungeon is told as a hard-won victory, by number', {
  pre: DUNGEON,
  body: `${BOSSES}
fire("PLAYER_DEAD"); fire("PLAYER_DEAD"); fire("PLAYER_DEAD")
boss("Edwin VanCleef")
local e = last()
local text = SkaldAPI.Render(e)
fire("PLAYER_DEAD"); NOW = NOW + 100
boss("Rhahk'Zor")
local nxt = last()
RES = (e.kind == "boss" and e.tries == 3 and text:find("VanCleef", 1, true) and nxt.arg == "Rhahk'Zor" and nxt.tries == 1)
  and "ok" or ("tries=" .. tostring(e.tries) .. " text=" .. text .. " next=" .. tostring(nxt.tries))`,
});

run('a boss without falls, or with falls long forgotten, is told as usual', {
  pre: DUNGEON,
  body: `${BOSSES}
boss("Rhahk'Zor")
local plain = last().tries
fire("PLAYER_DEAD"); NOW = NOW + 3 * 3600
boss("Sneed's Shredder")
RES = (plain == nil and last().tries == nil) and "ok" or "a stale fall counted"`,
});

run('falls outside a dungeon do not count for a boss', {
  body: `${BOSSES}
fire("PLAYER_DEAD"); fire("PLAYER_DEAD")
IsInInstance = function() return true, "party" end
GetInstanceInfo = function() return "The Deadmines", "party", 1, "", 5, 0, false, 36 end
boss("Edwin VanCleef")
RES = (last().tries == nil) and "ok" or "falls outside were counted"`,
});

run('five hard-won victories in a row do not repeat a sentence', {
  pre: DUNGEON,
  body: `${BOSSES}
local seen, same = {}, 0
for i = 1, 5 do
  fire("PLAYER_DEAD"); fire("PLAYER_DEAD")
  boss("Boss " .. i); NOW = NOW + 60
  local t = SkaldAPI.Render(last()):gsub("Boss %d+", "B")
  if seen[t] then same = same + 1 end
  seen[t] = true
end
RES = same == 0 and "ok" or (same .. " repeated")`,
});


const CHAIN = `LibStub = function(name) if name ~= "LibQuestDB-1.0" then return nil end return { GetQuest = function(_, id)
  if id == 100 then return { questLevel = 10, nextQuestInChain = 101 } end
  if id == 101 then return { questLevel = 10, preQuestSingle = { 100 }, nextQuestInChain = 102 } end
  if id == 102 then return { questLevel = 10, preQuestSingle = { 101 } } end
end } end`;

run('the end of a chain tells how many days the story took', {
  pre: CHAIN,
  body: `fire("QUEST_ACCEPTED", 1, 100); NOW = NOW + 4 * 86400 + 600
fire("QUEST_ACCEPTED", 2, 102)
fire("QUEST_TURNED_IN", 102, 5000, 0); runTimers()
local e; for i = #SkaldCharDB.entries, 1, -1 do if SkaldCharDB.entries[i].kind == "quest" then e = SkaldCharDB.entries[i]; break end end
local text = SkaldAPI.Render(e)
RES = (e.kind == "quest" and e.since == 4 and text:find("4 days", 1, true) and not text:find("{", 1, true))
  and "ok" or ("since=" .. tostring(e.since) .. " text=" .. text)`,
});

run('a chain finished the next day says yesterday; the same day, nothing special', {
  pre: CHAIN,
  body: `fire("QUEST_ACCEPTED", 1, 100); NOW = NOW + 86400 + 60
fire("QUEST_TURNED_IN", 102, 5000, 0); runTimers()
local one; for i = #SkaldCharDB.entries, 1, -1 do if SkaldCharDB.entries[i].kind == "quest" then one = SkaldCharDB.entries[i]; break end end
local text = SkaldAPI.Render(one)
NOW = NOW + 10
SkaldCharDB.questStart = {}
fire("QUEST_ACCEPTED", 1, 100); fire("QUEST_TURNED_IN", 102, 5000, 0); runTimers()
local same; for i = #SkaldCharDB.entries, 1, -1 do if SkaldCharDB.entries[i].kind == "quest" then same = SkaldCharDB.entries[i]; break end end
local fromYesterday = SkaldAPI.PoolFor(one) == ns.LOCALES.enUS.phrases.questChainYesterday   -- not every line of it says "yesterday"
RES = (one.since == 1 and fromYesterday and same.since == nil) and "ok" or ("one=" .. tostring(one.since) .. " same=" .. tostring(same.since) .. " " .. text)`,
});

run('the days a chain took stay out of the saved file once old and numerous', {
  body: `for i = 1, 305 do fire("QUEST_ACCEPTED", i, 9000 + i) end
SkaldCharDB.questStart[9001] = NOW - 90 * 86400
fire("QUEST_ACCEPTED", 1, 99999)
local n = 0 for _ in pairs(SkaldCharDB.questStart) do n = n + 1 end
RES = (SkaldCharDB.questStart[9001] == nil and n <= 306) and "ok" or ("kept " .. n)`,
});


const GROUP = `function IsInGroup() return true end
function UnitExists(u) return u == "party1" end
local realName = UnitName
function UnitName(u) if u == "party1" then return "Thorgar" end return "Tester" end`;
const COMPANION = (ago, extra = '') => SAVED('{}', `companions = { Thorgar = { first = NOW - 9 * 86400, last = NOW - ${ago}, seen = NOW - ${ago}, shared = true, pn = "The Deadmines" ${extra} } }`);

run('meeting again someone from a dungeon, after a while, is told with the place', {
  pre: `${GROUP}\n${COMPANION('3 * 86400')}`,
  body: `fire("GROUP_ROSTER_UPDATE"); runTimers()
local first = count("reunion")
local e
for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "reunion" then e = x end end
local text = e and SkaldAPI.Render(e) or ""
fire("GROUP_ROSTER_UPDATE"); runTimers()
RES = (first == 1 and count("reunion") == 1 and text:find("Thorgar", 1, true) and text:find("Deadmines", 1, true) and not text:find("{", 1, true))
  and "ok" or ("reunions " .. first .. "/" .. count("reunion") .. " text=" .. text)`,
});

run('a companion seen a few hours ago, or any when the option is off, is not a reunion', {
  pre: `${GROUP}\n${COMPANION('3 * 3600')}`,
  body: `fire("GROUP_ROSTER_UPDATE"); runTimers()
local recent = count("reunion")
SkaldCharDB.companions.Thorgar.seen = NOW - 5 * 86400; SkaldCharDB.companions.Thorgar.last = NOW - 5 * 86400
SkaldDB.companions = false
fire("GROUP_ROSTER_UPDATE"); runTimers()
RES = (recent == 0 and count("reunion") == 0) and "ok" or ("recent=" .. recent .. " off=" .. count("reunion"))`,
});

run('a boss in a group remembers who was there, and forgetting clears them', {
  pre: `${GROUP}\n${DUNGEON}`,
  body: `fire("BOSS_KILL", 1, "Edwin VanCleef"); runTimers()
local c = SkaldCharDB.companions and SkaldCharDB.companions.Thorgar
local kept = c and c.shared and c.pn
SlashCmdList.SKALD("forgetcompanions")
RES = (kept and SkaldCharDB.companions == nil) and "ok" or ("kept=" .. tostring(kept))`,
});

run('inviting someone who declines is not a group: no page and no goal until another player is in it', {
  body: `function IsInGroup() return true end
local members = 1
function GetNumGroupMembers() return members end
fire("GROUP_ROSTER_UPDATE"); runTimers()
local declined = count("party") + (SkaldCharDB.flags.party and 1 or 0)
members = 2
fire("GROUP_ROSTER_UPDATE"); runTimers()
RES = (declined == 0 and count("party") == 1 and SkaldCharDB.flags.party) and "ok" or ("after the invite: " .. declined .. ", after joining: " .. count("party"))`,
});

run('in a realmless world two players with the same first name and different surnames are two companions, and the page tells only the name', {
  body: `function IsInGroup() return true end
function UnitExists(u) return u == "party1" or u == "party2" end
function UnitName(u) if u == "party1" then return "Adson", "Flexhota" elseif u == "party2" then return "Adson", "Marvik" end return "Tester" end
function IsInInstance() return true, "party" end
function GetInstanceInfo() return "The Deadmines", "party", 1, "", 5, 0, false, 36 end
fire("BOSS_KILL", 1, "Edwin VanCleef"); runTimers()
local c = SkaldCharDB.companions or {}
local boss
for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "boss" then boss = x end end
local text = boss and SkaldAPI.Render(boss) or ""
local hidden = boss and ns.HideNames(text, boss) or ""
RES = (c["Adson-Flexhota"] and c["Adson-Marvik"] and not c.Adson and text:find("Adson", 1, true) and not text:find("Flexhota", 1, true)
  and not hidden:find("Adson", 1, true)) and "ok" or ("companions: " .. tostring(c["Adson-Flexhota"]) .. "/" .. tostring(c["Adson-Marvik"]) .. " text=" .. text .. " hidden=" .. hidden)`,
});

run('the companions kept are no more than the cap, the oldest dropped', {
  body: `local entry
SkaldCharDB.companions = {}
for i = 1, 230 do SkaldCharDB.companions["P" .. i] = { first = 1, last = i, seen = i, shared = true } end
function IsInGroup() return true end
function UnitExists(u) return u == "party1" end
function UnitName(u) if u == "party1" then return "New" end return "Tester" end
IsInInstance = function() return true, "party" end
GetInstanceInfo = function() return "The Deadmines", "party", 1, "", 5, 0, false, 36 end
fire("BOSS_KILL", 1, "Edwin VanCleef"); runTimers()
local n = 0 for _ in pairs(SkaldCharDB.companions) do n = n + 1 end
RES = (n <= 200 and SkaldCharDB.companions.New and SkaldCharDB.companions.P1 == nil) and "ok" or ("kept " .. n)`,
});

const MEMORY = (extra = '', note = '') => `${SAVED(`{ { t = NOW - 5 * 86400, kind = "zone", arg = "Darkshore", zone = "Darkshore", m = 1439, fav = true, ${note} idx = 1 } }`, extra)}
function UnitAffectingCombat() return false end`;
const GO_TO_DARKSHORE = `NOW = NOW + 60
SEEN = nil
local old = ns.ShowNotice
ns.ShowNotice = function(title, text, lines, secs, entry) SEEN = { title = title, text = text, entry = entry } end
function GetZoneText() return "Darkshore" end
fire("ZONE_CHANGED_NEW_AREA")`;

run('coming back to a land with a favourite page shows a quiet memory, once in a while', {
  pre: MEMORY(),
  body: `${GO_TO_DARKSHORE}
local first = SEEN and SEEN.text
SEEN = nil
function GetZoneText() return "Elwynn Forest" end; fire("ZONE_CHANGED_NEW_AREA")
NOW = NOW + 700
function GetZoneText() return "Darkshore" end; fire("ZONE_CHANGED_NEW_AREA")
RES = (first and first:find("Darkshore", 1, true) and SEEN == nil) and "ok" or ("first=" .. tostring(first) .. " again=" .. tostring(SEEN and SEEN.text))`,
});

run('Portuguese: quiet memories apply place articles in the notice itself', {
  pre: `__locale = "ptBR"\n${MEMORY()}`,
  body: `ns.ZoneNameOfMap = function() return "Ilhas do Eco" end
math.random = function() return 1 end
${GO_TO_DARKSHORE}
RES = (SEEN and SEEN.text:find("Já estive nas Ilhas do Eco", 1, true)) and "ok" or tostring(SEEN and SEEN.text)`,
});

run('a favourite note is the memory itself, in the player\'s own words', {
  pre: MEMORY('', 'favNote = "The best tea of my life",'),
  body: `${GO_TO_DARKSHORE}
RES = (SEEN and SEEN.text == '"The best tea of my life"' and SEEN.entry and SEEN.entry.fav) and "ok" or ("text=" .. tostring(SEEN and SEEN.text))`,
});

const ANNIV = (daysAgo, extra = '') => `${SAVED(`{ { t = NOW - ${daysAgo} * 86400, kind = "zone", arg = "Darkshore", zone = "Darkshore", m = 1439, idx = 1 } }`, `stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = NOW - ${daysAgo} * 86400 } ${extra}`)}
function UnitAffectingCombat() return false end`;
const ANNIV_CHECK = `SEEN = nil
ns.ShowNotice = function(title, text, lines, secs, entry) SEEN = { title = title, text = text, entry = entry } end
ns.CheckAnniversary()`;
const ANNIV_RUN = `NOW = NOW + 60
${ANNIV_CHECK}`;
run('a week after the first page a quiet notice marks it, once', {
  pre: ANNIV(8),
  body: `${ANNIV_RUN}
local first = SEEN and SEEN.text
SEEN = nil; NOW = NOW + 3600; ns.CheckAnniversary()
RES = (first and not first:find("%", 1, true) and SkaldCharDB.anniv == 7 and SEEN == nil and SkaldAPI and true) and "ok" or ("first=" .. tostring(first) .. " anniv=" .. tostring(SkaldCharDB.anniv) .. " again=" .. tostring(SEEN))`,
});
run('a diary found long after a mark is brought up to date in silence', {
  pre: ANNIV(200),
  body: `${ANNIV_RUN}
RES = (SEEN == nil and SkaldCharDB.anniv == 100) and "ok" or ("seen=" .. tostring(SEEN and SEEN.text) .. " anniv=" .. tostring(SkaldCharDB.anniv))`,
});
run('no journey notice in a fresh diary, in combat, with memories off, or in a dungeon (and it waits, it is not lost)', {
  pre: ANNIV(3),
  body: `${ANNIV_RUN}
local fresh = SEEN
SkaldCharDB.stats.first = NOW - 8 * 86400
function UnitAffectingCombat() return true end
ns.CheckAnniversary()
local combat = SEEN
function UnitAffectingCombat() return false end
IsInInstance = function() return true, "party" end
ns.CheckAnniversary()
local dungeon = SEEN
IsInInstance = function() return false, "none" end
SkaldDB.memories = false
ns.CheckAnniversary()
local off = SEEN
RES = (fresh == nil and combat == nil and dungeon == nil and off == nil and SkaldCharDB.anniv == 7) and "ok" or ("fresh=" .. tostring(fresh) .. " combat=" .. tostring(combat) .. " dungeon=" .. tostring(dungeon) .. " off=" .. tostring(off))`,
});
run('the journey notices of every mark are told in the language of the client, with no stray tag', {
  pre: `__locale = "frFR"; ${ANNIV(8)}`,
  body: `NOW = NOW + 60
local all = {}
for _, step in ipairs({ 7, 30, 100, 365 }) do
  SkaldCharDB.anniv = nil
  SkaldCharDB.stats.first = NOW - step * 86400
  ${ANNIV_CHECK}
  all[#all + 1] = SEEN and SEEN.text or "NOTHING"
end
local text = table.concat(all, " | ")
RES = (not text:find("NOTHING", 1, true) and not text:find("{", 1, true) and not text:find("%s", 1, true)) and "ok" or text`,
});

run('no memory when the option is off, in combat, in a dungeon, or for a page of today', {
  pre: MEMORY(),
  body: `SkaldDB.memories = false
${GO_TO_DARKSHORE}
local off = SEEN
SkaldDB.memories = nil
function UnitAffectingCombat() return true end
function GetZoneText() return "Elwynn Forest" end; fire("ZONE_CHANGED_NEW_AREA")
function GetZoneText() return "Darkshore" end; fire("ZONE_CHANGED_NEW_AREA")
local combat = SEEN
function UnitAffectingCombat() return false end
SkaldCharDB.entries[1].t = NOW - 3600
function GetZoneText() return "Elwynn Forest" end; fire("ZONE_CHANGED_NEW_AREA")
function GetZoneText() return "Darkshore" end; fire("ZONE_CHANGED_NEW_AREA")
RES = (off == nil and combat == nil and SEEN == nil) and "ok" or ("off=" .. tostring(off) .. " combat=" .. tostring(combat) .. " young=" .. tostring(SEEN))`,
});


run('trade goods and gems below epic are not pages of "a good find" (a blue shard is a reagent, not a deed); gear, recipes and an epic material still are', {
  pre: `LOOT_ITEM_SELF = "You receive loot: %s."
GetItemInfoInstant = function(ref)
  local id = tonumber(tostring(ref):match("item:(%d+)"))
  if id == 701 then return id, "Trade Goods", "Enchanting", "", 134400, 7, 12 end      -- a shard
  if id == 702 then return id, "Gem", "Red", "", 134400, 3, 0 end                      -- a cut gem
  if id == 703 then return id, "Armor", "Cloth", "INVTYPE_CHEST", 134400, 4, 1 end     -- gear
  if id == 704 then return id, "Recipe", "Alchemy", "", 134400, 9, 6 end               -- a recipe
  return id, "Misc", "", "", 134400, 15, 0
end`,
  body: `local function loot(id, color, name) fire("CHAT_MSG_LOOT", "You receive loot: |cff" .. color .. "|Hitem:" .. id .. "::::::::15:::::|h[" .. name .. "]|h|r."); runTimers() end
loot(701, "0070dd", "Small Glimmering Shard")
loot(702, "0070dd", "Blue Gem")
local reagents = count("loot")
loot(703, "0070dd", "Blue Robe")
loot(704, "0070dd", "Blue Recipe")
loot(701, "a335ee", "Epic Essence")
RES = (reagents == 0 and count("loot") == 3) and "ok" or ("reagent pages=" .. reagents .. " total=" .. count("loot"))`,
});

run('making the same thing again is one page that counts them', {
  pre: `LOOT_ITEM_CREATED_SELF = "You create: %s."; LOOT_ITEM_CREATED_SELF_MULTIPLE = "You create: %sx%d."`,
  body: `local link = "|cff0070dd|Hitem:555::::::::15:::::|h[Worn Hatchet]|h|r"
local other = "|cff0070dd|Hitem:556::::::::15:::::|h[Worn Axe]|h|r"
fire("CHAT_MSG_LOOT", "You create: " .. link .. "."); runTimers()
fire("CHAT_MSG_LOOT", "You create: " .. link .. "."); runTimers()
fire("CHAT_MSG_LOOT", "You create: " .. link .. "x2."); runTimers()
local pages = count("loot")
local e = SkaldCharDB.entries[#SkaldCharDB.entries]
local text = SkaldAPI.Render(e)
fire("CHAT_MSG_LOOT", "You create: " .. other .. "."); runTimers()
NOW = NOW + 3000
fire("CHAT_MSG_LOOT", "You create: " .. link .. "."); runTimers()
RES = (pages == 1 and e.n == 4 and text:find("4", 1, true) and not text:find("{", 1, true) and count("loot") == 3)
  and "ok" or ("pages=" .. pages .. " n=" .. tostring(e.n) .. " text=" .. text .. " total=" .. count("loot"))`,
});


run('old pages of the same thing made again and again become one page', {
  pre: SAVED(`{
  { t = NOW - 600, kind = "loot", arg = "|cff0070dd|Hitem:555::::::::15:::::|h[Worn Hatchet]|h|r", src = "craft", iid = 555, tier = 3, zone = "x", m = false, idx = 1 },
  { t = NOW - 590, kind = "loot", arg = "|cff0070dd|Hitem:555::::::::15:::::|h[Worn Hatchet]|h|r", src = "craft", iid = 555, tier = 3, zone = "x", m = false, idx = 2 },
  { t = NOW - 580, kind = "loot", arg = "|cff0070dd|Hitem:555::::::::15:::::|h[Worn Hatchet]|h|r", src = "craft", iid = 555, tier = 3, zone = "x", m = false, idx = 3 },
  { t = NOW - 570, kind = "loot", arg = "|cff0070dd|Hitem:556::::::::15:::::|h[Worn Axe]|h|r", src = "craft", iid = 556, tier = 3, zone = "x", m = false, idx = 1 },
}`),
  body: `local e = SkaldCharDB.entries
local loot = {} for _, x in ipairs(e) do if x.kind == "loot" then loot[#loot + 1] = x end end
RES = (#loot == 2 and loot[1].n == 3 and loot[2].iid == 556 and not (SkaldAPI.Render(loot[1]):find("{", 1, true))) and "ok" or ("pages=" .. #e .. " n=" .. tostring(e[1].n))`,
});


const TAXI = `Enum = { FlightPathState = { Current = 0, Reachable = 1, Unreachable = 2 } }
C_TaxiMap = { GetAllTaxiNodes = function() return {
  { nodeID = 1, name = "Auberdine", state = 0 }, { nodeID = 2, name = "Rut'theran Village", state = 1 }, { nodeID = 3, name = "Far", state = 2 } } end }`;

run('a flight path is a page only for the master I am standing at, not for the ones I already knew', {
  pre: `${TAXI}\n${SAVED('{}', 'taxi = {}')}`,
  body: `fire("TAXIMAP_OPENED"); runTimers()
local e
for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "flight" then e = x end end
RES = (count("flight") == 1 and e.arg == "Auberdine" and SkaldCharDB.taxi[2] == true) and "ok" or ("pages " .. count("flight"))`,
});

run('a first look at the flight map of a character that knew several paths writes nothing', {
  pre: TAXI,
  body: `fire("TAXIMAP_OPENED"); runTimers()
RES = (count("flight") == 0 and SkaldCharDB.taxi[1] == true) and "ok" or ("pages " .. count("flight"))`,
});


const TIPLINES = `local lines = {}
local tip = setmetatable({ ClearLines = function() end, SetMinimumWidth = function() end,
  AddLine = function(_, t) lines[#lines + 1] = t end, AddDoubleLine = function() end }, { __index = function() return function() end end })`;

run('a quest page keeps the objective in the client language and the tooltip shows it', {
  pre: `function GetObjectiveText() return "Destrua o Selo da Lua Antigo." end
LibStub = function(name) if name ~= "LibQuestDB-1.0" then return nil end return {
  GetQuest = function() return { questLevel = 13 } end,
  GetQuestText = function() return { objectives = "Destroy the Ancient Moonstone Seal." } end,
  GetRewards = function() return {} end } end`,
  body: `__locale = "ptBR"
fire("QUEST_COMPLETE"); fire("QUEST_TURNED_IN", 102, 5000, 0); runTimers()
local e
for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "quest" then e = x end end
${TIPLINES}
ns.QuestTip(tip, e)
local all = table.concat(lines, "|")
RES = (e and e.ot == "Destrua o Selo da Lua Antigo." and all:find("Selo da Lua", 1, true) and not all:find("Destroy", 1, true))
  and "ok" or ("ot=" .. tostring(e and e.ot) .. " tip=" .. all)`,
});

run('an old quest page does not show the English text of QuestDB in another language', {
  pre: `LibStub = function(name) if name ~= "LibQuestDB-1.0" then return nil end return {
  GetQuest = function() return { questLevel = 13 } end,
  GetQuestText = function() return { objectives = "Destroy the Ancient Moonstone Seal." } end,
  GetRewards = function() return {} end } end
function GetLocale() return "ptBR" end`,
  body: `${TIPLINES}
ns.QuestTip(tip, { kind = "quest", arg = "Bashal'Aran", q = 1, tier = 3 })
local all = table.concat(lines, "|")
RES = (not all:find("Destroy", 1, true)) and "ok" or ("english shown: " .. all)`,
});


run('the quest text offered at the start is kept by quest id and used when it is handed in', {
  pre: `local current = 0; local text = "Mate as criaturas da praia."
function GetQuestID() return current end
function GetObjectiveText() return text end`,
  body: `current = 102; fire("QUEST_DETAIL")
text = ""; fire("QUEST_COMPLETE")
fire("QUEST_TURNED_IN", 102, 5000, 0); runTimers()
local e
for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "quest" then e = x end end
RES = (e and e.ot == "Mate as criaturas da praia." and (SkaldCharDB.questObj or {})[102] == nil) and "ok" or ("ot=" .. tostring(e and e.ot))`,
});

run('the quest text comes from the quest log when the dialog does not give it', {
  pre: `function GetQuestID() return 102 end
function GetObjectiveText() return "" end
C_QuestLog.GetLogIndexForQuestID = function() return 3 end
function GetQuestLogQuestText() return "Historia.", "Traga dez peles." end`,
  body: `fire("QUEST_COMPLETE")
fire("QUEST_TURNED_IN", 102, 5000, 0); runTimers()
local e
for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "quest" then e = x end end
RES = (e and e.ot == "Traga dez peles.") and "ok" or ("ot=" .. tostring(e and e.ot))`,
});


run('quest summaries select the gender of the player and expand localized tokens', {
  body: `function UnitSex() return 3 end
local female = ns.ExpandQuestText("$N, $G bravo: brava; $C de $R.$BVolte.")
function UnitSex() return 2 end
local male = ns.ExpandQuestText("$G bravo: brava;")
UnitSex = nil
local unknown = ns.ExpandQuestText("$G bravo: brava;")
RES = (female == "Tester, brava Hunter de Human. Volte." and male == "bravo" and unknown == "bravo")
  and "ok" or tostring(female)`,
});

run('crafted quantities follow the localized loot format including spacing and multiplication signs', {
  pre: `LOOT_ITEM_CREATED_SELF_MULTIPLE = "Voce cria: %s × %d."`,
  body: `local link = "|cff0070dd|Hitem:555::::::::15:::::|h[Worn Hatchet]|h|r"
fire("CHAT_MSG_LOOT", "Voce cria: " .. link .. " × 3."); runTimers()
fire("CHAT_MSG_LOOT", "Voce cria: " .. link .. " × 2."); runTimers()
local e = SkaldCharDB.entries[#SkaldCharDB.entries]
RES = (count("loot") == 1 and e.n == 5) and "ok" or ("quantity=" .. tostring(e.n))`,
});

run('words that agree with the speaker follow the sex of the character', {
  body: `local text = "Je suis tombé{g:|e} et {g:content|contente}."
local male = ns.Gendered(text)
function UnitSex() return 3 end
local female = ns.Gendered(text)
RES = (male == "Je suis tombé et content." and female == "Je suis tombée et contente." and ns.Gendered("sem marca") == "sem marca")
  and "ok" or (male .. " / " .. female)`,
});

run('all localized gender tags expand cleanly and do not repeat adjacently', {
  body: `local seen = {}
local function check(value, path)
  if type(value) == "string" then
    local pos = 1
    while true do
      local first, last, tag = value:find("({g:[^}]*})", pos)
      if not first then break end
      local nextFirst, _, nextTag = value:find("({g:[^}]*})", last + 1)
      if nextFirst == last + 1 and nextTag == tag then
        error("duplicate adjacent gender tag at " .. path .. ": " .. tag)
      end
      pos = last + 1
    end
    if value:find("{g:", 1, true) then
      for _, sex in ipairs({2, 3}) do
        function UnitSex() return sex end
        local expanded = ns.Gendered(value)
        if expanded:find("{g:", 1, true) then error("unexpanded gender tag at " .. path) end
      end
    end
  elseif type(value) == "table" and not seen[value] then
    seen[value] = true
    for key, child in pairs(value) do check(child, path .. "." .. tostring(key)) end
  end
end
check(ns.LOCALES, "LOCALES")
check(ns.CURATED, "CURATED")
check(ns.SagaTexts, "SagaTexts")
RES = "ok"`,
});

run('a page that carries a gender tag shows the right form, whatever the language', {
  pre: `function UnitSex() return 3 end`,
  body: `__locale = "frFR"
local e = { kind = "boss", arg = "Edwin VanCleef", tries = 3, zone = "x", t = NOW, idx = 1 }
local seen = false
for i = 1, 20 do e.idx = i; local t = SkaldAPI.Render(e); if t:find("{g:", 1, true) then seen = "tag left: " .. t end end
local r = { kind = "revive", arg = "Elwynn", zone = "Elwynn", t = NOW, idx = 1 }
for i = 1, 20 do r.idx = i; local t = SkaldAPI.Render(r); if t:find("{g:", 1, true) then seen = "tag left: " .. t end end
RES = seen == false and "ok" or seen`,
});


run('item exports keep the item name without game hyperlink codes', {
  pre: SAVED(`{ {t=NOW, kind="loot", arg="|cff0070dd|Hitem:555::::::::15:::::|h[Worn Hatchet]|h|r", iid=555, tier=3, zone="Elwynn", idx=1} }`),
  body: `for _, format in ipairs({"plain", "discord"}) do
local text = table.concat(SkaldAPI.BuildExport(format, "all"))
assert(text:find("Worn Hatchet", 1, true), text)
assert(not text:find("|H", 1, true) and not text:find("|h", 1, true) and not text:find("item:555", 1, true), text)
end
RES = "ok"`,
});

run('long quest summaries and stored objectives never split accented or four-byte characters', {
  body: `for _, letter in ipairs({"é", "😀"}) do
local result = ns.ExpandQuestText(string.rep("a", 229) .. letter .. "fim")
assert(utf8.len(result) and result == string.rep("a", 229) .. "...", "broken summary")
function GetQuestID() return 102 end
function GetObjectiveText() return string.rep("a", 239) .. letter .. "fim" end
fire("QUEST_DETAIL")
assert(SkaldCharDB.questObj[102] == string.rep("a", 239), "broken stored objective")
end
RES = "ok"`,
});

run('long exported notes remain valid UTF-8 at the message boundary', {
  pre: SAVED(`{ {t=NOW, kind="note", arg=string.rep("é",1100), zone="Elwynn", idx=1},
{t=NOW, kind="note", arg="a"..string.rep("é",1100), zone="Elwynn", idx=1} }`),
  body: `for _, format in ipairs({"plain", "discord"}) do
for _, text in ipairs(SkaldAPI.BuildExport(format, "all")) do
assert(utf8.len(text), "invalid UTF-8 in " .. format .. " export")
end end
RES = "ok"`,
});

/*GOALTESTS*/
run('goals already met when the diary first looks are marked quietly, without pages', {
  pre: SAVED('{}', 'taxi = { true, true, true, true, true, true }, companions = { Thorgar = { first = 1, last = 1, seen = 1, shared = true } }'),
  body: `local g = SkaldCharDB.goals or {}
RES = (count("goal") == 0 and g.flights5 and g.flights5.retro and g.companions1 and g.companions1.retro and not g.flights15 and not g.companions5)
  and "ok" or ("pages=" .. count("goal") .. " flights5=" .. tostring(g.flights5))`,
});

run('a goal reached after that is written as a page, with its name', {
  pre: `${GROUP}\n${DUNGEON}`,
  body: `fire("BOSS_KILL", 1, "Edwin VanCleef"); runTimers()
local e
for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "goal" and x.arg == "companions1" then e = x end end
local text = e and SkaldAPI.Render(e) or ""
RES = (e and e.arg == "companions1" and e.tier == 2 and text:find("The Road Has Company", 1, true) and text:find("(+10 points)", 1, true) and not text:find("{", 1, true)
  and SkaldCharDB.goals.companions1 and not SkaldCharDB.goals.companions1.retro) and "ok" or ("goal page: " .. text)`,
});

run('a goal is written once, and a goal page does not make another check run forever', {
  pre: `${GROUP}\n${DUNGEON}`,
  body: `fire("BOSS_KILL", 1, "Edwin VanCleef"); runTimers(); runTimers()
NOW = NOW + 100
fire("BOSS_KILL", 1, "Rhahk'Zor"); runTimers(); runTimers()
local n = 0
for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "goal" and x.arg == "companions1" then n = n + 1 end end
RES = (n == 1) and "ok" or ("companions1 written " .. n .. " times")`,
});

run('the goals tab opens and every goal has its name and text in each language', {
  pre: `__locale = "ptBR"`,
  body: `local tab = btn("Feitos")
local missing = {}
for _, g in ipairs(ns.GoalList) do
  if not ns.GoalUI.NAMES[g.id] then missing[#missing + 1] = "name " .. g.id end
  if not ns.GoalUI.FACT[g.fact] then missing[#missing + 1] = "fact " .. g.fact end
end
RES = (tab ~= nil and #missing == 0) and "ok" or ("tab=" .. tostring(tab) .. " missing: " .. table.concat(missing, ","))`,
});

run('the goals of the French client are all named', {
  pre: `__locale = "frFR"`,
  body: `local missing = {}
for _, g in ipairs(ns.GoalList) do
  if not ns.GoalUI.NAMES[g.id] then missing[#missing + 1] = g.id end
end
RES = (#missing == 0 and btn("Exploits") ~= nil) and "ok" or ("missing: " .. table.concat(missing, ","))`,
});

run('building and refreshing the goals tab raises no error', {
  pre: `local realPcall = pcall
ERRS = ""
pcall = function(f, ...)
  local r = { realPcall(f, ...) }
  if not r[1] and tostring(r[2]):find("G:", 1, true) then ERRS = ERRS .. tostring(r[2]) .. "; " end
  return table.unpack(r)
end`,
  body: `local tab = btn("Deeds")
if tab and tab._OnClick then tab._OnClick(tab) end
fire("BOSS_KILL", 1, "Edwin VanCleef"); runTimers(); runTimers()
RES = (tab ~= nil and ERRS == "") and "ok" or ("tab=" .. tostring(tab) .. " errors: " .. ERRS)`,
});




run('a goal reached says what it was about, and its row opens the page', {
  pre: `${SAVED(`{
  { t = 1792000000, kind = "quest", arg = "A Lenda do Vento", q = 5, cend = 4, tier = 3, zone = "x", m = false, idx = 1 },
}`, 'goals = { chains1 = { t = 1, retro = true } }, goalsInit = true')}
local opened
`,
  body: `local tab = btn("Deeds")
tab._OnClick(tab)
for i = #frames, 1, -1 do local f = frames[i]; local c = rawget(f, "cat"); if c and c.key == "story" and f._OnClick then f._OnClick(f); break end end
SkaldAPI.OpenEntry = function(e) opened = e end
local rowWithEvidence
for i = #frames, 1, -1 do
  local f = frames[i]
  if rawget(f, "evidence") then rowWithEvidence = f; break end
end
RES = (rowWithEvidence and rowWithEvidence.evidence:find("A Lenda do Vento", 1, true) and rowWithEvidence.evidence:find("4", 1, true)
  and rowWithEvidence.entry and rowWithEvidence.entry.kind == "quest") and "ok"
  or ("row: " .. tostring(rowWithEvidence and rowWithEvidence.evidence))`,
});


run('a boss page keeps the id of the encounter and of the instance (so a shared chronicle can tell the same boss in any language); without them nothing is invented', {
  pre: DUNGEON,
  body: `${BOSSES}
fire("ENCOUNTER_START", 573, "Edwin VanCleef")
fire("ENCOUNTER_END", 573, "Edwin VanCleef", 1, 5, 1); runTimers()
local e = last()
local withId = (e.kind == "boss" and e.enc == 573 and type(e.iid) == "number")
-- a boss told by BOSS_KILL without an encounter id keeps none
fire("BOSS_KILL", nil, "Some Boss"); runTimers()
local f = last()
RES = (withId and f.kind == "boss" and f.enc == nil) and "ok" or ("enc=" .. tostring(e.enc) .. " iid=" .. tostring(e.iid) .. " second enc=" .. tostring(f.enc))`,
});

run('where the client announces encounters, the falls are those at that very boss', {
  pre: DUNGEON,
  body: `${BOSSES}
fire("PLAYER_DEAD"); fire("PLAYER_DEAD"); fire("PLAYER_DEAD")
fire("ENCOUNTER_START", 573, "Edwin VanCleef")
fire("PLAYER_DEAD")
fire("ENCOUNTER_END", 573, "Edwin VanCleef", 1, 5, 1); runTimers()
local e = last()
RES = (e.kind == "boss" and e.tries == 1) and "ok" or ("tries=" .. tostring(e.tries))`,
});

run('a boss killed with no falls at him, after falls at another, is told as usual', {
  pre: DUNGEON,
  body: `${BOSSES}
fire("ENCOUNTER_START", 1, "Rhahk'Zor"); fire("PLAYER_DEAD"); fire("PLAYER_DEAD")
fire("ENCOUNTER_END", 1, "Rhahk'Zor", 1, 5, 0)
fire("ENCOUNTER_START", 2, "Sneed's Shredder"); fire("ENCOUNTER_END", 2, "Sneed's Shredder", 1, 5, 1); runTimers()
local e = last()
RES = (e.kind == "boss" and e.arg == "Sneed's Shredder" and e.tries == nil) and "ok" or ("tries=" .. tostring(e.tries))`,
});


run('the export hides the names of other players unless asked to show them', {
  pre: SAVED(`{ { t = 1792000000, kind = "reunion", arg = "Thorgar", zone = "x", pn = "The Deadmines", idx = 1 },
  { t = 1792000100, kind = "boss", arg = "Edwin VanCleef", with = { "Thorgar", "Mira" }, zone = "x", idx = 1 } }`, 'companions = { Thorgar = { first = 1, last = 1, shared = true }, Mira = { first = 1, last = 1, shared = true } }'),
  body: `local hidden = table.concat(SkaldAPI.BuildExport("plain", "all"), " ")
SkaldDB.exportHideNames = false
local shown = table.concat(SkaldAPI.BuildExport("plain", "all"), " ")
RES = (not hidden:find("Thorgar", 1, true) and not hidden:find("Mira", 1, true) and hidden:find("a companion", 1, true)
  and shown:find("Thorgar", 1, true)) and "ok" or ("hidden: " .. hidden)`,
});


run('the Reader text has a header, the pages, escapes, and a checksum that matches its body', {
  pre: SAVED(`{ { t = 1792000000, kind = "zone", arg = "Elwynn Forest", zone = "Elwynn Forest", idx = 1 },
  { t = 1792000100, kind = "note", arg = "a caret ^ and a line" .. string.char(10) .. "break", zone = "x", fav = true, favNote = "my note" },
  { t = 1792000200, kind = "level", arg = 5, zone = "x", idx = 1 } }`, 'stats = { counts = { quest = 3 }, deathZones = {}, tiers = { [2] = 1 }, played = 600, first = 1792000000 }, goals = { pets1 = { t = 5, retro = true } }'),
  body: `local parts = SkaldAPI.BuildExport("reader", "all")
local text = parts[1] or ""
local nl = string.char(10)
local header, body = text:match("^([^" .. nl .. "]*)" .. nl .. "(.*)$")
local fields = {}
for f in (header .. "^"):gmatch("([^%^]*)%^") do fields[#fields + 1] = f end
local h = 5381
for i = 1, #body do h = (h * 31 + body:byte(i)) % 4294967296 end
local pages = 0
for line in (body .. nl):gmatch("([^" .. nl .. "]*)" .. nl) do if line:sub(1, 2) == "P^" then pages = pages + 1 end end
local escaped = body:find(string.char(92) .. "p", 1, true) and body:find(string.char(92) .. "n", 1, true)
RES = (#parts == 1 and fields[1] == "H" and fields[2] == "SKALDREADER1" and tonumber(fields[9]) == pages and tonumber(fields[10]) == 1 and tonumber(fields[11]) == 1
  and tonumber(fields[12]) == h and pages >= 3 and escaped and body:find("N^quest^3", 1, true) and body:find("G^pets1", 1, true) and body:find("my note", 1, true))
  and "ok" or ("header=" .. tostring(header) .. " pages=" .. pages .. " sum=" .. tostring(fields[12]) .. "/" .. h)`,
});

run('a long diary comes in several parts, each with its own checksum, and no page is cut in two', {
  body: `local nl = string.char(10)
for i = 1, 400 do
  table.insert(SkaldCharDB.entries, { t = 1792000000 + i, kind = "note", arg = string.rep("word ", 60) .. i, zone = "x" })
end
local parts = SkaldAPI.BuildExport("reader", "all")
local total, ok = 0, true
for n, text in ipairs(parts) do
  local header, body = text:match("^([^" .. nl .. "]*)" .. nl .. "(.*)$")
  local fields = {}
  for f in (header .. "^"):gmatch("([^%^]*)%^") do fields[#fields + 1] = f end
  local h = 5381
  for i = 1, #body do h = (h * 31 + body:byte(i)) % 4294967296 end
  if tonumber(fields[12]) ~= h or tonumber(fields[10]) ~= n or tonumber(fields[11]) ~= #parts then ok = false end
  for line in (body .. nl):gmatch("([^" .. nl .. "]*)" .. nl) do
    if line:sub(1, 2) == "P^" then total = total + 1 end
    if line ~= "" and not line:match("^[SNTGVPMD]%^") then ok = false end
  end
end
RES = (#parts >= 2 and ok and total >= 400) and "ok" or ("parts=" .. #parts .. " ok=" .. tostring(ok) .. " pages=" .. total)`,
});


run('only quests of some rarity keep their description on the page', {
  pre: `function GetQuestID() return 102 end
function GetObjectiveText() return "Do the thing." end`,
  body: `fire("QUEST_DETAIL"); fire("QUEST_COMPLETE")
local function turnIn(id, xp) fire("QUEST_TURNED_IN", id, xp, 0); runTimers() end
turnIn(102, 100000)
local rich
for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "quest" then rich = x end end
RES = (rich and (rich.tier or 0) >= 2 and rich.ot == "Do the thing.") and "ok" or ("rich tier=" .. tostring(rich and rich.tier) .. " ot=" .. tostring(rich and rich.ot))`,
});


const FLAVOR_COUNT = `math.randomseed(11)
for i = 1, 600 do NOW = NOW + 60; fire("PLAYER_LEVEL_UP", 5 + i % 30) end
local flavored, pages = 0, 0
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "level" then pages = pages + 1; if e.fl then flavored = flavored + 1 end end end`;

run('class and race pools of eight lines are drawn as often as the plain ones', {
  body: `${FLAVOR_COUNT}
RES = (pages >= 100 and flavored / pages > 0.25) and "ok" or ("flavoured " .. flavored .. " of " .. pages)`,
});

run('a short class or race pool is drawn less often, so it does not repeat at once', {
  body: `local P = ns.LOCALES.enUS.phrases
P.class_HUNTER_level = { "one %s", "two %s" }
P.race_Human_level = { "three %s", "four %s" }
${FLAVOR_COUNT}
RES = (pages >= 100 and flavored / pages < 0.2) and "ok" or ("flavoured " .. flavored .. " of " .. pages)`,
});



const SCALE_AT = `function scaleAt(w, h, want)
  UIParent.GetWidth = function() return w end
  UIParent.GetHeight = function() return h end
  SkaldDB.bookScale = want
  local got
  SkaldFrame.SetScale = function(_, v) got = v end
  fire("DISPLAY_SIZE_CHANGED")
  return got
end
local function near(a, b) return a and math.abs(a - b) < 0.01 end`;

run('the book is drawn smaller on a small screen, never larger than the player chose', {
  body: `${SCALE_AT}
RES = (near(scaleAt(1920, 1080, nil), 1) and near(scaleAt(1024, 768, nil), 1.0) and near(scaleAt(800, 600, nil), 0.7837)
  and near(scaleAt(400, 300, nil), 0.5)) and "ok"
  or ("1920x1080=" .. tostring(scaleAt(1920, 1080, nil)) .. " 800x600=" .. tostring(scaleAt(800, 600, nil)))`,
});

run('the size the player chose is kept within what the screen holds', {
  body: `${SCALE_AT}
RES = (near(scaleAt(1920, 1080, 1.5), 1.5) and near(scaleAt(1366, 768, 1.5), 1.2447) and near(scaleAt(1920, 1080, 0.8), 0.8))
  and "ok" or ("1.5@1080=" .. tostring(scaleAt(1920, 1080, 1.5)) .. " 1.5@768=" .. tostring(scaleAt(1366, 768, 1.5)))`,
});

run('/skald size sets the size of the book, and auto takes it back', {
  body: `${SCALE_AT}
SlashCmdList.SKALD("size 125")
local set = SkaldDB.bookScale
SlashCmdList.SKALD("size auto")
local auto = SkaldDB.bookScale
SlashCmdList.SKALD("size banana")
RES = (set == 1.25 and auto == nil and SkaldDB.bookScale == nil) and "ok" or ("set=" .. tostring(set) .. " auto=" .. tostring(auto))`,
});

const OTHER_STATE = `pets = { Wolf = { n = 1 } }, petNow = "Wolf", companions = { Thorgar = { first = 1, last = 1 } }, taxi = { [5] = true }, goals = { pets1 = { t = 5 } }, goalsInit = true, rep = { Stormwind = 3 }, questStart = { [9] = 1 }, attempts = { Boss = 2 }, resume = { next = "go" }`;

run('a diary of another character takes its pets, companions, flights and goals with it, and gives them back', {
  pre: `SkaldCharDB = { entries = { { t = 1792000000, kind = "zone", arg = "Elwynn Forest", zone = "x", idx = 1 } }, visited = {}, flags = {}, guid = "OLD", ${OTHER_STATE} }`,
  body: `local db = SkaldCharDB
local function has(t, k) return type(t) == "table" and t[k] ~= nil end
local clean = not has(db.pets, "Wolf") and not has(db.companions, "Thorgar") and not has(db.taxi, 5) and not has(db.goals, "pets1")
  and not has(db.rep, "Stormwind") and not has(db.questStart, 9) and not has(db.attempts, "Boss") and db.petNow ~= "Wolf"
  and not (db.resume and db.resume.next == "go")
local kept = db.previous and db.previous[1] and db.previous[1].state and db.previous[1].state.pets and db.previous[1].state.companions
if not clean or not kept then RES = "clean=" .. tostring(clean) .. " kept=" .. tostring(kept) return end
db.pets = { Cat = {} }
ns.RestoreLatestArchive()
RES = (db.pets and db.pets.Wolf and not db.pets.Cat and db.companions and db.companions.Thorgar and db.taxi and db.taxi[5]
  and db.goals and db.goals.pets1 and db.petNow == "Wolf" and db.previous[1].state.pets.Cat) and "ok" or "not restored"`,
});

run('erasing the diary erases what it knew about the character as well', {
  pre: SAVED(`{ { t = 1792000000, kind = "zone", arg = "Elwynn Forest", zone = "x", idx = 1 } }`, OTHER_STATE),
  body: `StaticPopupDialogs.SKALD_CLEAR.OnAccept()
local db = SkaldCharDB
RES = (#db.entries == 0 and db.pets == nil and db.companions == nil and db.taxi == nil and db.goals == nil and db.rep == nil
  and db.questStart == nil and db.attempts == nil and db.resume == nil) and "ok" or "something stayed"`,
});

run('a name with its realm is hidden in an export, and so is the note of a favourite page', {
  pre: SAVED(`{ { t = 1792000000, kind = "boss", arg = "Edwin VanCleef", with = { "Alice-Realm" }, zone = "x", idx = 1, fav = true, favNote = "Alice saved me" },
  { t = 1792000100, kind = "reunion", arg = "Bob-Area52", zone = "x", pn = "The Deadmines", idx = 1 } }`, 'companions = { ["Alice-Realm"] = { first = 1, last = 1, shared = true } }'),
  body: `local plain = table.concat(SkaldAPI.BuildExport("plain", "all"), " ")
local reader = table.concat(SkaldAPI.BuildExport("reader", "all"), " ")
local leak = plain:find("Alice", 1, true) or plain:find("Realm", 1, true) or plain:find("Bob", 1, true) or plain:find("Area52", 1, true)
  or reader:find("Alice", 1, true) or reader:find("Realm", 1, true) or reader:find("Bob", 1, true)
SkaldDB.exportHideNames = false
local shown = table.concat(SkaldAPI.BuildExport("reader", "all"), " ")
RES = (not leak and shown:find("Alice saved me", 1, true)) and "ok" or ("leak: " .. tostring(leak) .. " | " .. reader:sub(1, 300))`,
});

run('a phrase is not told again within ten pages of the same kind (when its pool has eleven or more), and never within five', {
  body: `for i = 1, 90 do fire("PLAYER_LEVEL_UP", 1 + (i % 9)) end
local seen, bad = {}, nil
for _, e in ipairs(SkaldCharDB.entries) do
  if e.kind == "level" then
    local list = SkaldAPI.PoolFor(e)
    local ph = list[e.idx]
    local keep = (#list >= 11) and 10 or math.min(5, #list - 1)
    for i = math.max(1, #seen - keep + 1), #seen do if seen[i] == ph then bad = "repeated in a pool of " .. #list .. ": " .. tostring(ph):sub(1, 50) end end
    seen[#seen + 1] = ph
  end
end
RES = (count("level") >= 80 and not bad) and "ok" or (bad or "no pages")`,
});

run('a note, a restored diary and an erased diary make the book measure its pages again', {
  pre: `SkaldCharDB = { entries = { { t = 1792000000, kind = "zone", arg = "Elwynn Forest", zone = "x", idx = 1 } }, visited = {}, flags = {}, guid = "OLD" }`,
  body: `local rev = ns.layoutRev or 0
ns.RestoreLatestArchive()
local afterRestore = ns.layoutRev or 0
StaticPopupDialogs.SKALD_CLEAR.OnAccept()
local afterClear = ns.layoutRev or 0
RES = (afterRestore > rev and afterClear > afterRestore) and "ok" or ("rev " .. rev .. " -> " .. afterRestore .. " -> " .. afterClear)`,
});

run('turning old one-line notes into pages makes the book measure its pages again', {
  pre: SAVED(`{ { t = 1792000000, kind = "zone", arg = "Elwynn Forest", zone = "x", idx = 1 } }`, 'notes = { ["2026-10-01"] = "an old note" }'),
  body: `RES = ((ns.layoutRev or 0) > 0 and count("note") == 1) and "ok" or ("rev " .. tostring(ns.layoutRev) .. " notes " .. count("note"))`,
});

run('an old archive without map keys makes them again from its pages, so a zone is not told twice', {
  pre: `SkaldCharDB = { entries = { { t = 1792000000, kind = "zone", arg = "Darkshore", zone = "Darkshore", idx = 1, m = 1439 } }, visited = { Darkshore = true }, flags = {}, guid = "P1", mapKeysDone = true,
  previous = { { guid = "OLD", t = 1, entries = { { t = 1791000000, kind = "zone", arg = "Darkshore", zone = "Darkshore", idx = 1, m = 1439 } }, visited = { Darkshore = true }, stats = nil } } }`,
  body: `ns.RestoreLatestArchive()
local before = count("zone")
function GetZoneText() return "Costa Negra" end
fire("ZONE_CHANGED_NEW_AREA"); runTimers()
RES = (before == 1 and count("zone") == 1) and "ok" or ("zones " .. before .. " -> " .. count("zone"))`,
});

run('the export window shows the label of the player-names button, in every format', {
  pre: SAVED(`{ { t = 1792000000, kind = "zone", arg = "Elwynn Forest", zone = "x", idx = 1 } }`),
  body: `SlashCmdList.SKALD("export")
local hidden = btn("Player names: hidden")
SkaldDB.exportFormat = "reader"
SlashCmdList.SKALD("export")
local inReader = btn("Player names: hidden")
if hidden then hidden._OnClick(hidden) end
RES = (hidden and inReader and btn("Player names: shown")) and "ok" or ("hidden=" .. tostring(hidden) .. " reader=" .. tostring(inReader))`,
});

run('the export window changes parts without rebuilding the diary and selects the whole part for copying', {
  pre: SAVED('{}', 'goalsInit = true, goalsVer = 3, goals = {}, version = 99'),
  body: `for i = 1, 400 do table.insert(SkaldCharDB.entries, { t = 1792000000 + i, kind = "note", arg = string.rep("word ", 60) .. i, zone = "x" }) end
SkaldDB.exportFormat = "reader"; SkaldDB.exportScope = "all"
local builds = 0
local original = ns.BuildSaga
ns.BuildSaga = function(...) builds = builds + 1; return original(...) end
SlashCmdList.SKALD("export")
local edit
for i = #frames, 1, -1 do local candidate = frames[i]; local text = rawget(candidate, "_text")
  if candidate._kind == "EditBox" and type(text) == "string" and text:sub(1, 15) == "H^SKALDREADER1^" then edit = candidate; break end
end
assert(edit, "no export field")
local focused, selected = 0, 0
edit.SetFocus = function() focused = focused + 1 end
edit.HighlightText = function() selected = selected + 1 end
local back, forward, choose = btn("<"), btn(">"), btn("Select text")
assert(back and forward and choose, "copy controls missing")
local first = edit:GetText()
local firstDisabled = not back:IsEnabled()
forward._OnClick(forward)
local second = edit:GetText()
choose._OnClick(choose)
back._OnClick(back)
local restored = edit:GetText() == first
RES = (firstDisabled and first ~= second and restored and builds == 1 and focused == 3 and selected >= 3) and "ok"
  or ("builds=" .. builds .. " focus=" .. focused .. " selection=" .. selected .. " restored=" .. tostring(restored))`,
});

run('the export window adopts format changes when reopened and disables copying an empty selection', {
  pre: SAVED('{}', 'goalsInit = true, goalsVer = 3, goals = {}, version = 99'),
  body: `SkaldDB.exportFormat = "plain"
SlashCmdList.SKALD("export")
SkaldDB.exportFormat = "reader"
SlashCmdList.SKALD("export")
local choose = btn("Select text")
local readerChosen = btn("Reader")
assert(readerChosen and readerChosen.active, "format did not follow the setting")
SkaldCharDB.entries = {}
SlashCmdList.SKALD("export")
RES = (choose and not choose:IsEnabled() and not btn("<"):IsEnabled() and not btn(">"):IsEnabled()) and "ok" or "empty export still offers copying"`,
});

run('a pet family saved in another language is shown in the language of now', {
  pre: `__locale = "ptBR"
` + SAVED(`{}`),
  body: `local a, b, c = ns.FamilyLabel("Wolf"), ns.FamilyLabel("lobo"), ns.FamilyLabel("Wild Beast")
RES = (a == "Lobo" and b == "Lobo" and c == "Wild Beast" and ns.FamilyLabel(nil) == nil) and "ok" or (tostring(a) .. " " .. tostring(b) .. " " .. tostring(c))`,
});

run('a notice stays as long as the player chose: a number of seconds, until clicked, and a sample keeps its own time', {
  body: `local function life() for i = #frames, 1, -1 do local l = rawget(frames[i], "life") if l then return l end end end
ns.ShowNotice("T", "b", 3, 9, nil); local standard = life()
SkaldDB.noticeSecs = 10; ns.ShowNotice("T", "b", 3, 9, nil); local ten = life()
SkaldDB.noticeSecs = 0; ns.ShowNotice("T", "b", 3, 9, nil); local pinned = life()
SkaldDB.noticeSecs = 4; ns.PreviewNotice(12); local sample = life()
RES = (standard == 9 and ten == 10 and pinned >= 1e9 and sample == 12) and "ok" or (tostring(standard) .. " " .. tostring(ten) .. " " .. tostring(pinned) .. " " .. tostring(sample))`,
});

run('collection goals: an unready journal marks nothing, the first read marks quietly, a later mount is a page', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3'),
  body: `local ids = {}
C_MountJournal = { GetMountIDs = function() return ids end, GetMountInfoByID = function(id) return "m" .. id, 0, 0, false, true, 0, false, false, nil, false, id <= SKALD_OWNED, id end }
SKALD_OWNED = 0
local clock = 1000
GetTime = function() clock = clock + 30; return clock end
local function look() ns.CheckGoals() end
look()
local g = SkaldCharDB.goals
local unready = not g.mounts1 and not SkaldCharDB.collInit
for i = 1, 20 do ids[i] = i end
SKALD_OWNED = 6
look()
local first = g.mounts1 and g.mounts1.retro and g.mounts5 and g.mounts5.retro and not g.mounts10 and SkaldCharDB.collInit
SKALD_OWNED = 10
look()
local later = g.mounts10 and not g.mounts10.retro
local mountPages = 0
for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "goal" and tostring(x.arg):find("^mounts") then mountPages = mountPages + 1 end end
local _, without = ns.GoalScore()
C_PetJournal = { GetNumPets = function() return 5, 0 end }
clock = clock + 60
local _, withPets = ns.GoalScore()
RES = (unready and first and later and mountPages == 1 and withPets - without == 90) and "ok" or ("unready=" .. tostring(unready) .. " first=" .. tostring(first) .. " later=" .. tostring(later) .. " pages=" .. count("goal") .. " " .. (function() local t = {} for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "goal" then t[#t+1] = x.arg end end return table.concat(t, ",") end)())`,
});

run('goals that came with a later list are marked quietly in a diary that already looked, and the points follow the seals', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goals = { flights5 = { t = 5 } }, taxi = { true, true, true, true, true, true, true }, stats = { counts = { quest = 120, dungeon = 3, boss = 2, kill = 600 }, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: `local g = SkaldCharDB.goals
local earned, possible = ns.GoalScore()
-- flights5 was there before (5 points); the new ones (level 10 and 20, quests50, dungeons, bosses1, kills500) came quietly
local quiet = g.level10 and g.level10.retro and g.level20 and g.level20.retro and g.quests50 and g.quests50.retro and g.kills500 and g.kills500.retro
RES = (count("goal") == 0 and quiet and SkaldCharDB.goalsVer == 7 and earned > 5 and possible > 800 and ns.GoalPoints("level60") == 100
  and ns.GoalPoints("flights5") == 5) and "ok" or ("pages=" .. count("goal") .. " quiet=" .. tostring(quiet) .. " ver=" .. tostring(SkaldCharDB.goalsVer) .. " score=" .. earned .. "/" .. possible)`,
});

const SAGA_DIARY = (first = 1792000000, counts = 'quest = 80, boss = 3, death = 5', extra = '') => SAVED(`{
  { t = ${first}, kind = "zone", arg = "Elwynn Forest", zone = "Elwynn Forest", idx = 1 },
  { t = ${first + 90000}, kind = "level", arg = 10, zone = "Westfall", idx = 1 },
  { t = ${first + 180000}, kind = "boss", arg = "Hogger", zone = "Elwynn Forest", tries = 2, tier = 3, idx = 1 },
  { t = ${first + 260000}, kind = "death", arg = "Duskwood", zone = "Duskwood", idx = 1 },
}`, `stats = { counts = { ${counts} }, deathZones = { Duskwood = 3, Westfall = 1 }, tiers = {}, played = 100, first = ${first} },
  companions = { ["Aldor-Sakaldd"] = { first = 1, last = 50 }, ["Brisa-Sakaldd"] = { first = 1, last = 40 }, ["Cato-Sakaldd"] = { first = 1, last = 30 }, ["Dora-Sakaldd"] = { first = 1, last = 20 } },
  goals = { level10 = { t = 1, retro = true }, flights5 = { t = 2, retro = true } }, goalsInit = true, goalsVer = 3 ${extra}`);

run('saga refinement: Portuguese places contract correctly and the closing does not repeat the level or change narrator', {
  pre: '__locale = "ptBR"; ' + SAGA_DIARY(),
  body: `assert(ns.PlaceArticles("em {place}", "Clareiras de Tirisfal", "{place}") == "nas {place}", "plural place article missing")
assert(ns.PlaceArticles("de {place}", "Clareiras de Tirisfal", "{place}") == "das {place}", "plural place contraction missing")
local T = ns.SagaTexts.ptBR.POOLS
for _, phrase in ipairs(T.epilogue) do
  assert(not phrase:find("{level}",1,true) and not phrase:find("{name}",1,true), "closing repeats level or changes person")
  assert(phrase:find("{#pages:",1,true) or phrase:find("{pages}",1,true), "closing lost page count")
end
for _, loc in ipairs({ "ptBR", "enUS", "frFR", "esES", "esMX", "deDE" }) do
  for _, phrase in ipairs(ns.SagaTexts[loc].POOLS.falls) do
    assert(not phrase:lower():find("curandeiro",1,true) and not phrase:lower():find("spirit healer",1,true)
      and not phrase:lower():find("guérisseur",1,true), "death count claimed spirit healer visits")
  end
end
local entries, n = SkaldCharDB.entries, #SkaldCharDB.entries
local a, b = ns.BuildSaga(), ns.BuildSaga()
for i,c in ipairs(a) do assert(c.text == b[i].text, "revised story is not deterministic") end
assert(SkaldCharDB.entries == entries and #entries == n, "revision altered the diary")
RES = "ok"`,
});

for (const item of [
  {name: 'counted phrase after a standalone opening letter', text: 'O curandeiro de espíritos conhece o meu rosto: 2 visitas.', cutoff: 'curandeiro de espíritos conhece o meu rosto: 2', mark: '2 visitas'},
  {name: 'a protected name longer than eight words', text: 'O caminho cruzou a longa rota entre as colinas e os vales de uma terra distante.', cutoff: 'caminho cruzou a longa rota entre as colinas e os vales de uma terra', mark: 'a longa rota entre as colinas e os vales de uma terra distante'},
  {name: 'a single final word beside the drop cap', text: 'A estrada guardou memórias.', cutoff: 'estrada guardou', orphan: 'memórias.'},
]) run('saga refinement: the real composer preserves ' + item.name, {
  body: `local cutoff = #${JSON.stringify(item.cutoff)}
for _, fs in ipairs(FONTS) do
  fs.GetStringHeight = function(self)
    local s = self:GetText()
    local plain = type(s) == "string" and s:gsub("|c%x%x%x%x%x%x%x%x", ""):gsub("|r", "") or ""
    if plain == "X" .. string.char(10) .. "X" then return 40 end
    return #plain <= cutoff and 40 or 60
  end
end
ns.BuildSaga = function() return { { key = "epilogue", title = "Composition test", text = ${JSON.stringify(item.text)}, marks = { ${item.mark ? JSON.stringify(item.mark) : ''} } } } end
local tab = btn("Saga"); tab._OnClick(tab)
local intact = ${item.mark ? 'false' : 'true'}
for _, fs in ipairs(FONTS) do
  local s = fs:GetText()
  if type(s) == "string" then
    local plain = s:gsub("|c%x%x%x%x%x%x%x%x", ""):gsub("|r", "")
    ${item.mark ? `if plain:find(${JSON.stringify(item.mark)},1,true) then intact = true end` : `assert(plain ~= ${JSON.stringify(item.orphan)}, "single word orphan remained")`}
  end
end
assert(intact, "protected expression was split between text regions")
RES = "ok"`,
});

run('saga refinement: measured chapters preserve the opening and closing pages and balanced chapter pairs', {
  body: `local chapters = { {key="prologue",text="Opening"}, {key="road",text="Road"}, {key="stories",text="Stories"},
  {key="falls",text="Falls"}, {key="marks",text="Marks"}, {key="epilogue",text="Closing"} }
local pages = ns.SagaPages(chapters,17,342,function() return 160 end)
assert(#pages == 4 and #pages[1] == 1 and #pages[2] == 2 and #pages[3] == 2 and #pages[4] == 1, "opening/pairs/closing layout changed")
assert(pages[1][1].key == "prologue" and pages[4][1].key == "epilogue", "opening or closing shared a page")
RES = "ok"`,
});

run('saga refinement: highlighting numbers never recolours the digits inside another colour escape', {
  body: `ns.SetDarkMode(true)
ns.BuildSaga = function() return { { key="epilogue", title="Colour test",
  text="A estrada chegou ao nível 6, com 23 páginas guardadas.", marks={"6","23 páginas"} } } end
local tab=btn("Saga");tab._OnClick(tab)
local found=false
for _, fs in ipairs(FONTS) do
  local s=fs:GetText()
  if type(s)=="string" then
    local clean=s:gsub("|c%x%x%x%x%x%x%x%x",""):gsub("|r","")
    assert(not clean:find("|c",1,true),"nested/invalid colour escape in lettering")
    if clean:find("23 páginas",1,true) then found=true end
  end
end
assert(found,"highlighting lost the page count")
RES="ok"`,
});

run('saga refinement: paragraphs regain the full width below the sketch', {
  body: `for _, fs in ipairs(FONTS) do
  fs.SetWidth=function(self,w) self.qaWidth=w end
  fs.GetWidth=function(self) return rawget(self,"qaWidth") or 342 end
  fs.GetStringHeight=function(self)
    local text=self:GetText()
    text=type(text)=="string" and text:gsub("|c%x%x%x%x%x%x%x%x",""):gsub("|r","") or ""
    if text=="" then return 0 end
    if text=="X"..string.char(10).."X" then return 38 end
    local lines=math.max(1,math.ceil(#text/math.max(1,math.floor(self:GetWidth()/6))))
    return lines*16+(lines-1)*6
  end
end
local long="Eu sigo pela estrada e guardo cada memória do caminho. Cada passo ensina alguma coisa e deixa uma lembrança para contar depois. Levo comigo o que aprendi até a conclusão da jornada."
ns.BuildSaga=function() return {
 {key="road",title="Flow test",text=long,marks={}},
 {key="stories",title="Next chapter",text="Uma história curta para lembrar.",marks={}}
} end
local tab=btn("Saga");tab._OnClick(tab)
local title
for _,fs in ipairs(FONTS) do if fs:GetText()=="Flow test" then title=fs end end
local full=false
for _,fs in ipairs(FONTS) do
  local p=rawget(fs,"_pt");local s=fs:GetText()
  if p and p[2]==title and type(s)=="string" and s:find("jornada.",1,true) and fs:GetWidth()==SkaldAPI.CW then
    assert(p[5] <= -136,"full-width text overlaps sketch")
    full=true
  end
end
assert(full,"paragraph remained confined to the sketch column")
RES="ok"`,
});

run('the Saga: the same diary tells the same Saga, with every chapter, no stray tag and a page-sized text', {
  pre: SAGA_DIARY(),
  body: `local a, b = ns.BuildSaga(), ns.BuildSaga()
local same = #a == #b
for i = 1, #a do if not b[i] or a[i].text ~= b[i].text or a[i].title ~= b[i].title then same = false end end
local keys, worst, stray = {}, 0, ""
for _, c in ipairs(a) do
  keys[#keys + 1] = c.key
  if #c.text > worst then worst = #c.text end
  if c.text:find("{", 1, true) or c.text:find("}", 1, true) then stray = c.key end
end
local names = a[6] and a[6].text or ""
local wanted = "prologue,road,stories,war,falls,company,marks,epilogue"
RES = (same and table.concat(keys, ",") == wanted and worst <= 640 and stray == "" and names:find("Aldor", 1, true) and names:find("Cato", 1, true)
  and not names:find("Sakaldd", 1, true) and not names:find("Dora", 1, true) and a[4].text:find("Hogger", 1, true) and a[5].text:find("Duskwood", 1, true))
  and "ok" or ("same=" .. tostring(same) .. " keys=" .. table.concat(keys, ",") .. " worst=" .. worst .. " stray=" .. stray)`,
});

run('the Saga leaves out a chapter that has nothing to say, and never tells a zero', {
  pre: SAVED(`{
  { t = 1792000000, kind = "zone", arg = "Elwynn Forest", zone = "Elwynn Forest", idx = 1 },
  { t = 1792090000, kind = "level", arg = 10, zone = "Westfall", idx = 1 },
}`, 'stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1792000000 }, goals = {}, goalsInit = true, goalsVer = 3'),
  body: `local keys, zero = {}, false
for _, c in ipairs(ns.BuildSaga()) do
  keys[#keys + 1] = c.key
  if c.text:find("%f[%d]0%f[%D]") then zero = true end
end
local c = SkaldCharDB.stats.counts
RES = (table.concat(keys, ",") == "prologue,road,marks,epilogue" and not zero) and "ok" or (table.concat(keys, ",") .. " zero=" .. tostring(zero) .. " boss=" .. tostring(c.boss) .. " death=" .. tostring(c.death) .. " goals=" .. tostring(next(SkaldCharDB.goals)))`,
});

run('the Saga picks different phrases for different diaries, and each pool is reachable', {
  pre: SAGA_DIARY(),
  body: `local seen, n = {}, 0
for i = 1, 40 do
  SkaldCharDB.stats.first = 1792000000 + i * 7919
  local text = ns.BuildSaga()[1].text
  if not seen[text:sub(1, 14) .. text:len()] then seen[text:sub(1, 14) .. text:len()] = true; n = n + 1 end
end
RES = (n >= 6) and "ok" or ("only " .. n .. " different prologues in 40 diaries")`,
});

for (const [loc, who] of [['ptBR', 'Aldor'], ['frFR', 'Aldor'], ['esES', 'Aldor'], ['esMX', 'Aldor']]) {
  run(`the Saga of a woman in ${loc}: every form agrees, no tag is left, the names are the first names`, {
    pre: `__locale = "${loc}"; function UnitSex() return 3 end
${SAGA_DIARY(1792000000, 'quest = 80, boss = 3, death = 5', ', level = 60')}`,
    body: `local all = {}
for i = 1, 25 do
  SkaldCharDB.stats.first = 1792000000 + i * 104729
  for _, c in ipairs(ns.BuildSaga()) do all[#all + 1] = c.text end
end
local text = table.concat(all, " ")
local stray = text:find("{", 1, true) or text:find("}", 1, true)
RES = (not stray and #all >= 200 and not text:find("Sakaldd", 1, true) and text:find("${who}", 1, true)) and "ok" or ("stray=" .. tostring(stray) .. " n=" .. #all)`,
  });
}

run('the Epilogue of the Saga has a page of its own, the last one, whatever the size of the letter', {
  pre: SAGA_DIARY(),
  body: `local chapters = ns.BuildSaga()
local bad = {}
for _, size in ipairs({ 11, 13, 15, 20 }) do
  local pages = ns.SagaPages(chapters, size)
  local last = pages[#pages]
  if not (#last == 1 and last[1].key == "epilogue") then bad[#bad + 1] = "last at " .. size end
  for i = 1, #pages - 1 do for _, c in ipairs(pages[i]) do if c.key == "epilogue" then bad[#bad + 1] = "early at " .. size end end end
end
RES = (#bad == 0 and chapters[#chapters].key == "epilogue") and "ok" or table.concat(bad, ", ")`,
});

run('the Saga goes onto pages by the size of the letter: no chapter lost, none split, never more than three to a page', {
  pre: SAGA_DIARY(),
  body: `local chapters = ns.BuildSaga()
local ok, why = true, ""
local counts = {}
for _, size in ipairs({ 11, 13, 15, 20 }) do
  local pages = ns.SagaPages(chapters, size)
  local n, order = 0, {}
  for _, page in ipairs(pages) do
    if #page > 3 or #page == 0 then ok, why = false, "page of " .. #page .. " at " .. size end
    for _, c in ipairs(page) do n = n + 1; order[#order + 1] = c.key end
  end
  if n ~= #chapters then ok, why = false, "chapters lost at " .. size end
  for i, c in ipairs(chapters) do if order[i] ~= c.key then ok, why = false, "order at " .. size end end
  counts[#counts + 1] = #pages
end
RES = (ok and counts[1] <= counts[3] and counts[3] <= counts[4] and counts[4] > counts[1]) and "ok" or (why .. " pages=" .. table.concat(counts, "/"))`,
});

for (const [loc, pats] of [['enUS', ['count', 'tally']], ['ptBR', ['%f[%a]conta%f[%A]']], ['frFR', ['%f[%a]compte%f[%A]']], ['esES', ['%f[%a]cuenta%f[%A]']], ['esMX', ['%f[%a]cuenta%f[%A]']]]) {
  run(`the Saga of ${loc} does not count in every chapter: at most two chapters use the counting formula`, {
    pre: `__locale = "${loc}"; ${SAGA_DIARY()}`,
    body: `local worst, at = 0, 0
for i = 1, 60 do
  SkaldCharDB.stats.first = 1792000000 + i * 7919
  local n = 0
  for _, c in ipairs(ns.BuildSaga()) do
    local low = c.text:lower()
    for _, p in ipairs({ ${pats.map(p => JSON.stringify(p)).join(', ')} }) do
      if low:find(p) then n = n + 1; break end
    end
  end
  if n > worst then worst, at = n, i end
end
RES = (worst <= 2) and "ok" or ("a Saga counted in " .. worst .. " chapters (seed " .. at .. ")")`,
  });
}

run('the Saga writes the singular for one and the plural for many', {
  pre: SAGA_DIARY(1792000000, 'quest = 1, boss = 1, death = 1'),
  body: `local text = {}
for i = 1, 40 do
  SkaldCharDB.stats.first = 1792000000 + i * 7919
  for _, c in ipairs(ns.BuildSaga()) do text[#text + 1] = c.text end
end
local all = table.concat(text, " ")
RES = (not all:find("1 quests", 1, true) and not all:find("1 falls", 1, true) and not all:find("1 bosses", 1, true) and not all:find("1 days", 1, true)
  and all:find("1 quest", 1, true) and not all:find("{", 1, true)) and "ok" or "plural form wrong"`,
});

run('the Saga of falls the diary does not place does not invent a place, and the prologue only says where the first page was written', {
  pre: SAVED(`{
  { t = 1792000000, kind = "zone", arg = "Elwynn Forest", zone = "Elwynn Forest", idx = 1 },
  { t = 1792090000, kind = "level", arg = 10, zone = "Westfall", idx = 1 },
}`, 'stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1792000000 }, goals = {}, goalsInit = true, goalsVer = 3') + `
function GetStatistic(id) if id == 60 then return "7" end return "--" end`,
  body: `local seen, bad = false, nil
for i = 1, 40 do
  SkaldCharDB.stats.first = 1792000000 + i * 7919
  for _, c in ipairs(ns.BuildSaga()) do
    if c.key == "falls" then seen = true; if c.text:find("Duskwood") or c.text:lower():find("unknown") or c.text:find("?", 1, true) then bad = c.text end end
    if c.key == "prologue" and (c.text:find("set out from") or c.text:find("starts in") or c.text:find("began in")) then bad = c.text end
  end
end
RES = (seen and not bad) and "ok" or tostring(bad or "no falls chapter")`,
});

for (const [loc, home, land] of [['enUS', 'Shadowglen', 'Teldrassil'], ['ptBR', 'Umbravale', 'Teldrassil'], ['frFR', 'Sylvarde', 'Teldrassil'], ['esES', 'Cañada Umbría', 'Teldrassil'], ['esMX', 'Cañada Umbría', 'Teldrassil']]) {
  run(`the Saga of ${loc} tells where a race is born, and the first page only when it was written elsewhere`, {
    pre: `__locale = "${loc}"; ${SAGA_DIARY()}
function UnitRace() return "Night Elf", "NightElf" end
C_Map.GetAreaInfo = function(id) if id == 188 then return "${home}" end if id == 141 then return "${land}" end end
function GetCategoryList() return { 1 } end
function GetCategoryNumAchievements() return 2 end
function GetAchievementInfo(cat, i) if i == 1 then return 7, "x", 10, true, 10, 10, 26 end return 8, "y", 10, true, 10, 12, 26 end`,
    body: `local texts = {}
for i = 1, 30 do
  SkaldCharDB.stats.first = 1792000000 + i * 7919
  texts[#texts + 1] = ns.BuildSaga()[1].text
end
local all = table.concat(texts, " ")
-- the first page was written in Darkshore, not where a Night Elf is born: it is told too
local born = all:find("${home}", 1, true) and all:find("${land}", 1, true)
local firstPage = all:find("Darkshore", 1, true)
-- written where the race begins: no first page sentence
SkaldCharDB.entries[1].zone = "${home}"
local same = ns.BuildSaga()[1].text
RES = (born and firstPage and not same:find("Darkshore", 1, true) and not all:find("{", 1, true)) and "ok"
  or ("born=" .. tostring(born) .. " first=" .. tostring(firstPage) .. " same=" .. same)`,
  });
}

run('the Saga of a race it does not know is told without a birthplace', {
  pre: SAGA_DIARY() + `
function UnitRace() return "Pandaren", "Pandaren" end`,
  body: `local text = ns.BuildSaga()[1].text
RES = (text:find("Darkshore", 1, true) and not text:find("born", 1, true)) and "ok" or text`,
});

const TTS = `SPOKEN = {}
C_VoiceChat = { SpeakText = function(voice, text, rate, volume, overlap) SPOKEN[#SPOKEN + 1] = { voice = voice, text = text, rate = rate, volume = volume } end,
  StopSpeakingText = function() STOPPED = (STOPPED or 0) + 1 end }
C_TTSSettings = { GetVoiceOptionID = function() return 3 end, GetSpeechRate = function() return 1 end, GetSpeechVolume = function() return 80 end }`;
run('/skald read speaks the newest page with the voice settings of the game, and stops on request', {
  pre: TTS + `\n` + SAGA_DIARY(),
  body: `ns.SpeechOn = true
SlashCmdList.SKALD("read")
local first = SPOKEN[1]
local e = SkaldCharDB.entries[#SkaldCharDB.entries]
SlashCmdList.SKALD("read stop")
RES = (first and first.voice == 3 and first.rate == 1 and first.volume == 80 and #first.text > 10 and not first.text:find("{", 1, true) and STOPPED and not ns.Speaking()) and "ok"
  or ("spoken=" .. tostring(first and first.text) .. " stopped=" .. tostring(STOPPED))`,
});

run('/skald read saga speaks the chapters one piece after the other, advancing when the game says a piece is done', {
  pre: TTS + `\n` + SAGA_DIARY(),
  body: `ns.SpeechOn = true
SlashCmdList.SKALD("read saga")
local n0 = #SPOKEN
local guard = 0
while ns.Speaking() and guard < 80 do fire("VOICE_CHAT_TTS_PLAYBACK_FINISHED"); guard = guard + 1 end
local joined = {}
for _, s in ipairs(SPOKEN) do joined[#joined + 1] = s.text; if #s.text > 400 then joined = nil; break end end
RES = (n0 == 1 and #SPOKEN >= 8 and joined and not ns.Speaking() and table.concat(joined, " "):find("Prologue", 1, true)) and "ok"
  or ("first=" .. n0 .. " total=" .. #SPOKEN)`,
});

run('/skald read says so when the client has no text-to-speech, and when there is nothing to read', {
  pre: SAGA_DIARY(),
  body: `SlashCmdList.SKALD("read")
local off = not ns.SpeechAvailable() and SPOKEN == nil
ns.SpeechOn = true
RES = (off and not ns.SpeechAvailable() and SPOKEN == nil) and "ok" or "spoke without an API or with the switch off"`,
});

run('the cover shows the tall Tauren from further away, so head and hands stay inside the arch', {
  pre: `function UnitRace() return "Tauren", "Tauren" end`,
  body: `local tauren = ns.CoverZoom()
UnitRace = function() return "Human", "Human" end
local human = ns.CoverZoom()
RES = (tauren > human and human == 0.8) and "ok" or ("tauren " .. tostring(tauren) .. " human " .. tostring(human))`,
});

run('the Saga says "an Orc" and "an Undead", never "a Orc"', {
  pre: SAGA_DIARY() + `
function UnitRace() return "Orc", "Orc" end`,
  body: `local bad
for i = 1, 40 do
  SkaldCharDB.stats.first = 1792000000 + i * 7919
  local text = ns.BuildSaga()[1].text
  if text:find("[Aa] Orc") then bad = text end
end
UnitRace = function() return "Undead", "Scourge" end
for i = 1, 40 do
  SkaldCharDB.stats.first = 1792000000 + i * 104729
  local text = ns.BuildSaga()[1].text
  if text:find("[Aa] Undead") then bad = text end
end
RES = (not bad) and "ok" or bad`,
});

run('goals whose source changed come quietly to a diary that already looked (the game counts more quests than the diary)', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 2, goals = { level10 = { t = 1 }, level20 = { t = 1 } }, stats = { counts = { quest = 30 }, deathZones = {}, tiers = {}, played = 1, first = 1 }') + `
function GetStatistic(id) if id == 98 then return "200" end return "--" end`,
  body: `local g = SkaldCharDB.goals
RES = (count("goal") == 0 and g.quests50 and g.quests50.retro and g.quests150 and g.quests150.retro and not g.quests400)
  and "ok" or ("pages=" .. count("goal") .. " q50=" .. tostring(g.quests50 and g.quests50.retro))`,
});

run('the Saga tab turns its pages through the corners: the first spread cannot go back, the last cannot go on, and both can turn in between', {
  pre: SAGA_DIARY(),
  body: `local tab = btn("Saga")
tab._OnClick(tab)
local prev, nextB
for _, f in ipairs(frames) do
  if f._OnClick and rawget(f, "tex") and rawget(f, "_alpha") then
    if f._alpha < 1 then prev = f else nextB = f end
  end
end
if not (prev and nextB) then RES = "corners not found" else
  local first = prev._alpha < 1 and nextB._alpha == 1
  local guard = 0
  while nextB._alpha == 1 and guard < 10 do nextB._OnClick(nextB); guard = guard + 1 end
  local last = nextB._alpha < 1 and prev._alpha == 1
  prev._OnClick(prev)
  local back = nextB._alpha == 1
  RES = (first and last and back and guard >= 1 and SkaldDB.errors == nil) and "ok"
    or ("first=" .. tostring(first) .. " last=" .. tostring(last) .. " back=" .. tostring(back) .. " turns=" .. guard)
end`,
});

run('the Cartographer lists dungeons, raids and battlegrounds after the lands, marks the ones the character entered, and the diary keeps the visit', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: `C_Map.GetMapInfo = function(id) return { name = "Land " .. id, mapType = 3, parentMapID = 0 } end
local inside, zoneName = true, "Salao dos Thanes"
function IsInInstance() return inside, "party" end
function GetInstanceInfo() return zoneName, "party", 1, "Normal", 5, 0, false, 3065, 5 end
function GetZoneText() return zoneName end
local before = ns.Cartographer.WalkedInstance(3065)
ns.NoteInstanceForTest()
local after = ns.Cartographer.WalkedInstance(3065)
local groups = ns.Cartographer.Places()
local total = #groups[1].items + #groups[2].items + #groups[3].items
local inRaid, inBg = false, false
for _, m in ipairs(groups[2].items) do if m.id == 533 then inRaid = true end end
for _, m in ipairs(groups[3].items) do if m.id == 489 then inBg = true end end
local category = {}
for _, g in ipairs(groups) do for _, m in ipairs(g.items) do category[m.id] = g.key end end
local classified = #groups[1].items == 30 and #groups[2].items == 8 and #groups[3].items == 6
  and category[2856] == "raids" and category[2784] == "dungeons" and category[2875] == "dungeons"
  and category[3005] == "bgs" and category[2997] == "bgs"
local tab = btn("Charts")
tab._OnClick(tab)
local P = ns.Cartographer.pager
local guard = 0
while P.CanNext() and guard < 20 do P.Turn(1); ns.Cartographer.refresh(); guard = guard + 1 end
local named = true
for _, g in ipairs(groups) do for _, m in ipairs(g.items) do if not m.name or m.name == "" or m.name:find("^map_") then named = false end end end
RES = (not before and after and total == 44 and inRaid and inBg and classified and groups[1].items[1] and named and guard >= 2 and SkaldDB.errors == nil) and "ok"
  or ("before " .. tostring(before) .. " after " .. tostring(after) .. " total " .. total .. " guard " .. guard .. " err " .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

run('a dungeon whose inside is named as its outside still gets its page at the door, once', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: `local inside = false
function IsInInstance() return inside, inside and "party" or "none" end
function GetInstanceInfo() return "Deadmines", inside and "party" or "none", 1, "Normal", 5, 0, false, inside and 36 or 0, 5 end
function GetZoneText() return "Deadmines" end
ns.CheckZoneForTest()
inside = true
ns.CheckZoneForTest()
ns.CheckZoneForTest()
local n, iid = 0, nil
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "dungeon" then n = n + 1; iid = e.iid end end
RES = (n == 1 and iid == 36 and SkaldDB.errors == nil) and "ok" or ("dungeon pages " .. n .. " iid " .. tostring(iid))`,
});

run('a reload inside an instance writes its page and marks it for the Cartographer', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }') + `
function IsInInstance() return true, "party" end
function GetInstanceInfo() return "Deadmines", "party", 1, "Normal", 5, 0, false, 36, 5 end
function GetZoneText() return "Deadmines" end`,
  body: `local n = 0
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "dungeon" and e.iid == 36 then n = n + 1 end end
RES = (n == 1 and ns.Cartographer.WalkedInstance(36) and SkaldDB.errors == nil) and "ok"
  or ("pages " .. n .. " walked " .. tostring(ns.Cartographer.WalkedInstance(36)))`,
});

run('a dungeon page is told by the id of the instance: its name follows the language, also for a page written before the id was kept', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: `local a = { kind = "dungeon", zone = "Sal\\195\\163o dos Thanes", arg = "Sal\\195\\163o dos Thanes", iid = 3065 }
local b = { kind = "dungeon", zone = "Sal\\195\\163o dos Thanes", arg = "Sal\\195\\163o dos Thanes" }
local c = { kind = "dungeon", zone = "Somewhere Else", arg = "Somewhere Else" }
RES = (ns.PlaceName(a) == "The Hall of Thanes" and ns.PlaceName(b) == "The Hall of Thanes" and ns.PlaceName(c) == "Somewhere Else") and "ok"
  or (tostring(ns.PlaceName(a)) .. " / " .. tostring(ns.PlaceName(b)) .. " / " .. tostring(ns.PlaceName(c)))`,
});

run('the Cartographer shows a group of four maps two to a page, big and centred, and keeps the grid for the larger groups', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: `C_Map.GetMapInfo = function(id) return { name = "Land " .. id, mapType = 3, parentMapID = 0 } end
-- the two newer fields (Gilneas, Darkspear) are taken out so the group of battlegrounds has the four of the first game: this scenario is about a group of four
ns.ZoneCard.INSTANCE_ART[3005] = nil; ns.ZoneCard.INSTANCE_ART[2997] = nil
-- Keep seven raids here to also cover balancing an odd-sized group; the full catalogue is checked separately.
ns.ZoneCard.INSTANCE_ART[2856] = nil
SkaldCharDB.visitedInstances = { [489] = true }
local tab = btn("Charts")
tab._OnClick(tab)
local P = ns.Cartographer.pager
local cells = {}
for _, f in ipairs(frames) do if rawget(f, "map") and rawget(f, "slotX") then cells[#cells + 1] = f end end
local function shown() local n = {} for _, c in ipairs(cells) do if c._shown ~= false and c.info then n[#n + 1] = c end end return n end
local guard, seenBig, seenGrid, bgOk, bigCount = 0, false, false, false, 0
local raidSplit, unbalanced = nil, false
local last
while guard < 30 do
  ns.Cartographer.refresh()
  local s = shown()
  local big = s[1] and s[1].big
  if big then
    seenBig = true
    for _, c in ipairs(s) do
      local at = assert(rawget(c, "_pt"), "big map lacks a position")
      assert(-at[5] + c:GetHeight() <= 430.01, "large map group crosses the page foot")
    end
    local names = {}
    for _, c in ipairs(s) do names[#names + 1] = c.info.id end
    last = { n = #s, names = names, slots = { s[1] and s[1].slot, s[2] and s[2].slot, s[3] and s[3].slot, s[4] and s[4].slot }, pages = { s[1] and s[1].page, s[3] and s[3].page } }
    if #s == 4 then bigCount = bigCount + 1 end
    for _, c in ipairs(s) do if c.info.id == 489 and c.walked then bgOk = true end end
  elseif #s > 0 then
    seenGrid = true
    local left, right, hasNaxx = 0, 0, false
    for _, c in ipairs(s) do if c.page == 0 then left = left + 1 else right = right + 1 end if c.info.id == 533 then hasNaxx = true end end
    if hasNaxx then raidSplit = left .. "/" .. right end
    if left < right or left > right + 1 or left + right < 2 then unbalanced = true end
  end
  if not P.CanNext() then break end
  P.Turn(1); guard = guard + 1
end
RES = (seenBig and seenGrid and bigCount == 1 and bgOk and last.n == 4 and last.slots[1] == 1 and last.slots[2] == 2 and last.slots[3] == 1 and last.slots[4] == 2
  and last.pages[1] == 0 and last.pages[2] == 1 and raidSplit == "4/3" and not unbalanced and SkaldDB.errors == nil) and "ok"
  or ("split " .. tostring(raidSplit) .. " unbalanced " .. tostring(unbalanced) .. " big " .. tostring(seenBig) .. " grid " .. tostring(seenGrid) .. " bigCount " .. bigCount .. " last " .. tostring(last and last.n) .. " err " .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

run('the full Cartographer catalogue shows six battlegrounds and eight raids in balanced normal grids', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: `C_Map.GetMapInfo = function(id) return { name = "Land " .. id, mapType = 3, parentMapID = 0 } end
local tab = btn("Charts")
tab._OnClick(tab)
local P = ns.Cartographer.pager
local cells = {}
for _, f in ipairs(frames) do if rawget(f, "map") and rawget(f, "slotX") then cells[#cells + 1] = f end end
local seenBg, seenRaid, guard = false, false, 0
while guard < 30 do
  ns.Cartographer.refresh()
  local visible, left, right, hasGilneas, hasDarkspear, hasScarlet, normal = 0, 0, 0, false, false, false, true
  for _, c in ipairs(cells) do
    if c._shown ~= false and c.info then
      visible = visible + 1
      if c.page == 0 then left = left + 1 else right = right + 1 end
      if c.big then normal = false end
      if c.info.id == 3005 then hasGilneas = true end
      if c.info.id == 2997 then hasDarkspear = true end
      if c.info.id == 2856 then hasScarlet = true end
    end
  end
  if hasGilneas or hasDarkspear then
    assert(hasGilneas and hasDarkspear and normal and visible == 6 and left == 3 and right == 3, "six battlegrounds must share a balanced normal grid")
    seenBg = true
  end
  if hasScarlet then
    assert(normal and visible == 8 and left == 4 and right == 4, "Scarlet Enclave must share the eight-raid grid")
    seenRaid = true
  end
  if not P.CanNext() then break end
  P.Turn(1); guard = guard + 1
end
RES = (seenBg and seenRaid and SkaldDB.errors == nil) and "ok" or "missing full-catalogue grid"`,
});

run('the Cartographer tab opens, shows the maps in colour where the diary has seen the character and faded elsewhere, turns its pages and raises no error', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: `C_Map.GetMapInfo = function(id) return { name = "Land " .. id, mapType = 3, parentMapID = 0 } end
SkaldCharDB.visitedMaps = { ["map:1429"] = true, ["map:1426"] = true, ["map:7"] = true }
local tab = btn("Charts")
if not tab then RES = "no Cartographer tab" else
  tab._OnClick(tab)
  local list = ns.Cartographer.List()
  local walked = ns.Cartographer.Count(list)
  -- a click on a walked land opens its detail, the corner goes back
  local cell
  for _, f in ipairs(frames) do if rawget(f, "map") and f._OnClick and f.info and not cell then cell = f end end
  local opened, backOk = false, false
  if cell then
    SkaldCharDB.visitedMaps["map:" .. cell.info.id] = true
    ns.Cartographer.refresh()
    for i = 1, 20 do table.insert(SkaldCharDB.entries, { kind = "zone", m = cell.info.id, t = 1700000000 + i, idx = 1 }) end
    cell._OnClick(cell)
    assert(not ns.Cartographer.headings[1]:IsShown() and not ns.Cartographer.headings[1].subtitle:IsShown(), "map detail repeats the grid heading over its own title")
    local P = ns.Cartographer.pager
    -- twenty pages written there are three pages of seven: the corner turns on twice, then there is no more
    opened = P.CanPrev() and P.CanNext()
    P.Turn(1); ns.Cartographer.refresh(); P.Turn(1); ns.Cartographer.refresh()
    opened = opened and not P.CanNext()
    P.Turn(-1); P.Turn(-1); P.Turn(-1)   -- back to page 1, then out to the grid
    ns.Cartographer.refresh()
    backOk = not ns.Cartographer.pager.CanPrev()   -- the grid again, on its first spread
    assert(ns.Cartographer.headings[1]:IsShown() and ns.Cartographer.headings[1].subtitle:IsShown(), "returning from a map lost the shared heading")
  end
  RES = (cell and opened and backOk and #list >= 50 and walked == 2 and ns.Cartographer.Walked(1429) and (SkaldDB.errors == nil)) and "ok"
    or ("list " .. #list .. " walked " .. walked .. " errors: " .. tostring(SkaldDB.errors and SkaldDB.errors[1]))
end`,
});

run('the Saga tab opens, turns its pages and raises no error', {
  pre: SAGA_DIARY(),
  body: `local tab = btn("Saga")
if not tab then RES = "no Saga tab" else
  tab._OnClick(tab)
  RES = (SkaldDB.errors == nil) and "ok" or ("errors: " .. tostring(SkaldDB.errors[1]))
end`,
});

const ZONE_STUBS = `C_Map.GetMapInfo = function(id) return { mapType = 3, name = "Teldrassil", parentMapID = 1414 } end
C_Map.GetBestMapForUnit = function() return 1438 end
function UnitRace() return "Human", "Human", 1 end
function UnitClass() return "Mage", "MAGE", 8 end`;
const ZONE_ART = `C_Map.GetMapArtLayers = function() return { { layerWidth = 1002, layerHeight = 668, tileWidth = 256, tileHeight = 256 } } end
C_Map.GetMapArtLayerTextures = function() local t = {} for i = 1, 12 do t[i] = 1000 + i end return t end
C_MapExplorationInfo = { GetExploredMapTextures = function() return { { textureWidth = 300, textureHeight = 200, offsetX = 100, offsetY = 50, fileDataIDs = { 11, 12 } }, { textureWidth = 256, textureHeight = 256, offsetX = 0, offsetY = 0, fileDataIDs = { 13 } }, { isShownByMouseOver = true, textureWidth = 256, textureHeight = 256, fileDataIDs = { 14 } } } end }`;
const ZONE_DB = `local quests = {
  [1] = { zoneOrSort = 10 }, [2] = { zoneOrSort = 10 }, [3] = { zoneOrSort = 10, hidden = "retired" },
  [4] = { zoneOrSort = 10, requiredRaces = 2 }, [5] = { zoneOrSort = 10, specialFlags = 1 }, [6] = { zoneOrSort = -22 },
}
local qdb = { GetQuestIds = function() return { 1, 2, 3, 4, 5, 6 } end, GetQuest = function(_, id) return quests[id] end,
  GetUiMapId = function() return 1438 end }
_G.LibStub = function() return qdb end
C_QuestLog = { IsQuestFlaggedCompleted = function(id) return id == 2 end }`;

run('the zone card counts the quests of the zone for the race and class, not the hidden nor the repeatable ones', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + '\n' + ZONE_ART + '\n' + ZONE_DB + `
local done, total = ns.ZoneCard.Quests(1438)
RES = (done == 1 and total == 2) and "ok" or ("done " .. tostring(done) .. " of " .. tostring(total))`,
});

run('the zone card reads the quests in steps in the background, and the book opened half-way through finishes the rest with none lost or counted twice', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + `
local ids, calls = {}, 0
for i = 1, 600 do ids[i] = i end
local qdb = { GetQuestIds = function() return ids end, GetQuest = function(_, id) calls = calls + 1; return { zoneOrSort = 10 } end, GetUiMapId = function() return 1438 end }
_G.LibStub = function() return qdb end
C_QuestLog = { IsQuestFlaggedCompleted = function(id) return id <= 5 end }
local queued = 0
C_Timer.After = function(_, fn) queued = queued + 1 end
ns.ZoneCard.WarmQuests()
local afterFirst = calls
local done, total = ns.ZoneCard.Quests(1438)
RES = (afterFirst == 0 and queued == 1 and done == 5 and total == 600 and calls == 600) and "ok"
  or ("first " .. afterFirst .. " queued " .. queued .. " done " .. tostring(done) .. " of " .. tostring(total) .. " calls " .. calls)`,
});

run('the zone card counts the quests of the zone from the table of the build, with no walk over the quest data, filtered by race and class', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + `
function GetBuildInfo() return "2.5.6", "1", "Jan 1 2026", 20506 end
-- the library must not be touched: 1 and 2 for everyone, 3 is for races with bit 2 only (not a Human, id 1), 4 for warriors only (class 1), the mage (class 8) keeps 1, 2 and 5
local touched = false
_G.LibStub = function() touched = true; return nil end
ns.QuestZones = { TBC = { [1438] = "1:0:0 2:0:0 3:2:0 4:0:1 5:0:0", [1411] = "9:0:0" }, Vanilla = { [1438] = "1:0:0" } }
C_QuestLog = { IsQuestFlaggedCompleted = function(id) return id == 2 or id == 5 end }
local done, total = ns.ZoneCard.Quests(1438)
local other, otherTotal = ns.ZoneCard.Quests(1411)
RES = (done == 2 and total == 3 and other == 0 and otherTotal == 1 and not touched and ns.ZoneCard.QuestState():find("TBC", 1, true)) and "ok"
  or ("done " .. tostring(done) .. " of " .. tostring(total) .. " / " .. tostring(other) .. " of " .. tostring(otherTotal) .. " touched " .. tostring(touched))`,
});

run('the zone card: a race newer than the quest data (Skyborne) takes the quests of its faction', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + '\n' + ZONE_ART + `
function UnitRace() return "Skyborne", "Skyborne", 90 end
function UnitFactionGroup() return "Alliance", "Alliance" end
local quests = { [1] = { zoneOrSort = 10 }, [2] = { zoneOrSort = 10, requiredRaces = 77 }, [3] = { zoneOrSort = 10, requiredRaces = 178 },
  [4] = { zoneOrSort = 10, requiredRaces = 1 } }
local qdb = { GetQuestIds = function() return { 1, 2, 3, 4 } end, GetQuest = function(_, id) return quests[id] end, GetUiMapId = function() return 1438 end }
_G.LibStub = function() return qdb end
C_QuestLog = { IsQuestFlaggedCompleted = function(id) return id == 2 end }
local done, total = ns.ZoneCard.Quests(1438)
RES = (done == 1 and total == 2) and "ok" or ("done " .. tostring(done) .. " of " .. tostring(total))`,
});

run("the zone card uses the game's map tiles for zones without custom art", {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + '\n' + ZONE_ART + '\n' + ZONE_DB + `
local card = ns.ZoneCard.Build(UIParent, 342)
card:Set(99999)
assert(card.mapBox:GetHeight() <= 196, "map tiles took the space needed by the three facts")
card:Set(1438)
assert(card.mapBox._pt[2] == 0 and card.mapBox:GetHeight() == 171, "switching to a drawing kept the tile-map inset or scale")
card:Set(99999)
RES = (#card.tiles == 12 and ns.ZoneCard.Regions(99999) == 3 and #card.found == 3) and "ok" or ("tiles " .. #card.tiles .. " found " .. #card.found)`,
});

run('the zone card uses custom map art without overlaying explored regions', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + '\n' + ZONE_ART + `
local card = ns.ZoneCard.Build(UIParent, 342)
card:Set(1438)
local hasArt = card.tiles[1] and card.tiles[1]._tex and card.tiles[1]._tex:find("map_teldrassil", 1, true)
RES = (hasArt and #card.tiles == 1 and #card.found == 0 and #card.mapCorners == 4 and card.compass ~= nil) and "ok" or "art or ornaments missing"`,
});

run('the zone card draws the map of the dungeon the character stands in, with no zone rows', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + `
local inside = true
function IsInInstance() return inside, "party" end
function GetInstanceInfo() return "Hall of Thanes", "party", 1, "Normal", 5, 0, false, 3065, 5 end
local inst = ns.ZoneCard.CurrentInstance()
local card = ns.ZoneCard.Build(UIParent, 342)
card:Set(0, inst)
local art = card.tiles[1] and card.tiles[1]._tex and card.tiles[1]._tex:find("map_hall_of_thanes", 1, true)
local rowsHidden = not card.rows[1].label:IsShown()
card:Set(1438)
local rowsBack = card.rows[1].label:IsShown()
function GetInstanceInfo() return "Somewhere", "party", 1, "Normal", 5, 0, false, 99999, 5 end
local none = ns.ZoneCard.CurrentInstance() == nil
inside = false
RES = (inst and inst.name == "Hall of Thanes" and art and rowsHidden and rowsBack and none and ns.ZoneCard.CurrentInstance() == nil) and "ok" or "instance card wrong"`,
});

run('the Burning Crusade starting zones use their own map art', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + `
local card = ns.ZoneCard.Build(UIParent, 342)
card:Set(1941)
local eversong = card.tiles[1] and card.tiles[1]._tex and card.tiles[1]._tex:find("map_eversong", 1, true)
card:Set(1943)
local azuremyst = card.tiles[1] and card.tiles[1]._tex and card.tiles[1]._tex:find("map_azuremyst", 1, true)
RES = (eversong and azuremyst) and "ok" or "Burning Crusade map art missing"`,
});

run('all new Classic middle-zone maps resolve to their custom art', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + '\n' + ZONE_ART + `
local maps = {
  [1436] = "map_westfall", [1432] = "map_lochmodan", [1439] = "map_darkshore",
  [1421] = "map_silverpine", [1413] = "map_barrens", [1433] = "map_redridge",
  [1431] = "map_duskwood", [1437] = "map_wetlands", [1440] = "map_ashenvale",
  [1424] = "map_hillsbrad", [1442] = "map_stonetalon", [1441] = "map_thousandneedles",
  [1445] = "map_dustwallow", [1443] = "map_desolace", [1444] = "map_feralas",
  [1417] = "map_arathi", [1416] = "map_alterac", [1418] = "map_badlands",
  [1435] = "map_swampsorrows", [1425] = "map_hinterlands",
}
local card = ns.ZoneCard.Build(UIParent, 342)
local ok = true
for id, name in pairs(maps) do
  card:Set(id)
  if #card.tiles ~= 1 or not card.tiles[1]._tex or not card.tiles[1]._tex:find(name, 1, true) then ok = false; break end
end
RES = ok and "ok" or "one or more custom maps missing"`,
});

run('all Classic high-level maps resolve to their custom art', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + '\n' + ZONE_ART + `
local maps = {
  [1434] = "map_stranglethorn", [1446] = "map_tanaris", [1449] = "map_ungoro",
  [1447] = "map_azshara", [1448] = "map_felwood", [1452] = "map_winterspring",
  [1451] = "map_silithus", [1450] = "map_moonglade", [1427] = "map_searinggorge",
  [1428] = "map_burningsteppes", [1419] = "map_blastedlands", [1430] = "map_deadwind",
  [1422] = "map_westernplague", [1423] = "map_easternplague",
}
local card = ns.ZoneCard.Build(UIParent, 342)
local ok = true
for id, name in pairs(maps) do
  card:Set(id)
  if #card.tiles ~= 1 or not card.tiles[1]._tex or not card.tiles[1]._tex:find(name, 1, true) then ok = false; break end
end
RES = ok and "ok" or "one or more Classic high-level maps missing"`,
});

run('all Burning Crusade maps resolve to their custom art', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + '\n' + ZONE_ART + `
local maps = {
  [1942] = "map_ghostlands", [1950] = "map_bloodmyst", [1957] = "map_quel_danas",
  [1944] = "map_hellfire", [1946] = "map_zangarmarsh", [1952] = "map_terokkar",
  [1951] = "map_nagrand", [1949] = "map_bladesedge", [1953] = "map_netherstorm",
  [1948] = "map_shadowmoon",
}
local card = ns.ZoneCard.Build(UIParent, 342)
local ok = true
for id, name in pairs(maps) do
  card:Set(id)
  if #card.tiles ~= 1 or not card.tiles[1]._tex or not card.tiles[1]._tex:find(name, 1, true) then ok = false; break end
end
RES = ok and "ok" or "one or more Burning Crusade maps missing"`,
});

run('the cover zoom: /skald zoom sets the distance of the camera, a wrong value changes nothing and auto gives the default back', {
  pre: `function UnitRace() return "Human", "Human", 1 end`,
  body: `local base = ns.CoverZoom()
local mine = nil
SlashCmdList.SKALD("zoom 90")
mine = ns.CoverZoom()
SlashCmdList.SKALD("zoom nonsense")
local kept = ns.CoverZoom() == 0.9
SlashCmdList.SKALD("zoom auto")
RES = (mine == 0.9 and kept and ns.CoverZoom() == base and SkaldDB.coverZoom == nil and base > 0 and SkaldDB.errors == nil) and "ok"
  or ("base=" .. tostring(base) .. " mine=" .. tostring(mine) .. " kept=" .. tostring(kept))`,
});

run('the lands of the Forever client resolve to their custom art', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + '\n' + ZONE_ART + `
local maps = { [2482] = "map_hyjal", [2652] = "map_shendralas", [2548] = "map_riverpaths" }
local card = ns.ZoneCard.Build(UIParent, 342)
local ok = true
for id, name in pairs(maps) do
  card:Set(id)
  if #card.tiles ~= 1 or not card.tiles[1]._tex or not card.tiles[1]._tex:find(name, 1, true) then ok = false; break end
end
RES = ok and "ok" or "one or more Forever lands missing"`,
});

run('all capital maps resolve to their custom art', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + '\n' + ZONE_ART + `
local maps = {
  [1453] = "map_stormwind", [1455] = "map_ironforge", [1457] = "map_darnassus",
  [1947] = "map_exodar", [1454] = "map_orgrimmar", [1456] = "map_thunderbluff",
  [1458] = "map_undercity", [1954] = "map_silvermoon", [1955] = "map_shattrath",
}
local card = ns.ZoneCard.Build(UIParent, 342)
local ok = true
for id, name in pairs(maps) do
  card:Set(id)
  if #card.tiles ~= 1 or not card.tiles[1]._tex or not card.tiles[1]._tex:find(name, 1, true) then ok = false; break end
end
RES = ok and "ok" or "one or more capital maps missing"`,
});

run('the zone card still comes out without the map art and without QuestDB', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + `
C_Map.GetMapArtLayers = nil
C_MapExplorationInfo = nil
_G.LibStub = nil
local card = ns.ZoneCard.Build(UIParent, 342)
card:Set(99999)
local done, total = ns.ZoneCard.Quests(1438)
RES = (total == nil and done == 0 and ns.ZoneCard.Regions(1438) == nil) and "ok" or ("done " .. tostring(done) .. " total " .. tostring(total))`,
});

run('the Index shows the zone card on the right page when the contents fit on the left', {
  pre: SAGA_DIARY(),
  body: ZONE_STUBS + '\n' + ZONE_ART + '\n' + ZONE_DB + `
local tab = btn("Contents")
if not tab then RES = "no Contents tab" else
  tab._OnClick(tab)
  local made = 0
  for _, fr in ipairs(frames) do if rawget(fr, "tiles") and fr:IsShown() then made = made + 1 end end
  RES = (SkaldDB.errors == nil and made == 1) and "ok" or ("errors: " .. tostring(SkaldDB.errors and SkaldDB.errors[1]) .. " cards shown: " .. made)
end`,
});

run('the Days tab turns to the last spread: the day card sums up the day, with no error', {
  pre: SAGA_DIARY(),
  body: `local tab = btn("Journeys")
if not tab then RES = "no Days tab" else
  tab._OnClick(tab)
  local shown = 0
  for _, fr in ipairs(frames) do
    local rows = rawget(fr, "rows")
    if rows and rows[1] and rawget(rows[1], "key") == "level" and fr:IsShown() then shown = shown + 1 end
  end
  local c = ns.DayCard.Count({ level = 7, entries = { { kind = "quest" }, { kind = "quest" }, { kind = "zone" }, { kind = "death" }, { kind = "goal" } } })
  RES = (SkaldDB.errors == nil and c.level == 7 and c.quests == 2 and c.zones == 1 and c.falls == 1 and c.goals == 1 and c.pages == 5)
    and "ok" or ("errors: " .. tostring(SkaldDB.errors and SkaldDB.errors[1]) .. " shown " .. shown)
end`,
});

run('creatures slain are counted for the zone underfoot, the first look only sets the baseline', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: ZONE_STUBS + `
local KILLS = 100
function GetStatistic(id) if id == 107 then return tostring(KILLS) end return "--" end
runTimers()
ns.TrackKills()
local first = SkaldCharDB.zoneKills
KILLS = 112
ns.TrackKills()
RES = (first == nil and SkaldCharDB.zoneKills[1438] == 12) and "ok" or ("first " .. tostring(first) .. " then " .. tostring(SkaldCharDB.zoneKills and SkaldCharDB.zoneKills[1438]))`,
});

run('the title follows the points and the form of the character', {
  body: `local low, mid = ns.GoalTitle(0), ns.GoalTitle(160)
RES = (low ~= "" and mid ~= low and not low:find("{", 1, true) and not mid:find("{", 1, true) and ns.GoalTitle(5000) ~= mid) and "ok" or (low .. " | " .. mid)`,
});

run('titles come out right for a woman in French and Portuguese, and the notice of a goal tells its points', {
  pre: `__locale = "frFR"; function UnitSex() return 3 end`,
  body: `local fr = { ns.GoalTitle(0), ns.GoalTitle(60), ns.GoalTitle(160), ns.GoalTitle(320) }
local e = { kind = "goal", arg = "level10", tier = 1, idx = 1, t = 1, noExtras = true }
local text = SkaldAPI.Render(e)
local want = { "Nouvelle arrivante", "Voyageuse", "Routière", "Pionnière" }
for i = 1, 4 do if fr[i] ~= want[i] then RES = "fr " .. i .. ": " .. tostring(fr[i]) return end end
RES = text:find("(+5 points)", 1, true) and "ok" or ("no points in the notice text: " .. text)`,
});

run('a character who is not a hunter and has no pets is not counted the beasts in the points', {
  pre: SAVED('{}', 'goalsInit = true, version = 99, goalsVer = 2, goals = {}, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }')
    + '\nfunction UnitClass() return "Mage","MAGE" end',
  body: `local earned, possible = ns.GoalScore()
SkaldCharDB.pets = { Wolf = { t = 1 } }
local _, withPets = ns.GoalScore()
RES = (withPets - possible == 65) and "ok" or ("without " .. possible .. " with " .. withPets)`,
});

run('gold held and standings seen count for the goals of fortune and renown', {
  pre: SAVED('{}', 'version = 99, goalsInit = true, goalsVer = 2, goals = {}, rep = { Stormwind = 8, Darnassus = 5 }, stats = { counts = {}, deathZones = {}, tiers = {}, played = 1, first = 1 }')
    + '\nfunction GetMoney() return 5000000 end',
  body: `local f = ns.GoalFacts()
SkaldAPI.entryHook("quest"); runTimers(); runTimers()
local g = SkaldCharDB.goals
RES = (f.gold == 500 and f.repFriendly == 2 and f.repHonored == 1 and f.repExalted == 1 and g.gold100 and not g.gold1000 and g.repExalted and count("goal") >= 3)
  and "ok" or ("gold=" .. tostring(f.gold) .. " rep=" .. tostring(f.repFriendly) .. "/" .. tostring(f.repHonored) .. "/" .. tostring(f.repExalted) .. " pages=" .. count("goal"))`,
});

run('the seal that closes the book follows the faction, and anything unknown is neutral', {
  pre: SAVED('{}'),
  body: `RES = (ns.CloseSeal("Horde") == "ui_waxseal_horde" and ns.CloseSeal("Alliance") == "ui_waxseal_alliance"
  and ns.CloseSeal("Neutral") == "ui_waxseal_neutral" and ns.CloseSeal(nil) == "ui_waxseal_neutral" and ns.CloseSeal(false) == "ui_waxseal_neutral")
  and "ok" or "wrong seal"`,
});

run('a day in a land with a known climate has its weather doodle at the foot, and any other land does not', {
  pre: THREE_DAYS,
  body: `local function drawn()
  local out = ""
  for _, side in ipairs(SkaldFrame.sides) do
    for _, t in ipairs(rawget(side, "doodles") or {}) do if rawget(t, "_shown") then out = out .. rawget(t, "_tex") end end
  end
  return out
end
SkaldAPI.OpenEntry(SkaldCharDB.entries[1])
local rain = drawn()
local ids = ns.WeatherOf(1411) == "sun" and ns.WeatherOf(1426) == "snow" and ns.WeatherOf(1429) == "partly" and ns.WeatherOf(1424) == "cloudy" and ns.WeatherOf(99999) == nil and ns.WeatherOf(nil) == nil
for _, e in ipairs(SkaldCharDB.entries) do e.m, e.zm = 99999, 99999 end
ns.layoutRev = (ns.layoutRev or 0) + 1
SkaldAPI.OpenEntry(SkaldCharDB.entries[2])
local plain = drawn()
RES = (rain:find("wxd_rain", 1, true) and ids and not plain:find("wxd_", 1, true)) and "ok"
  or ("doodles " .. rain .. ", ids " .. tostring(ids) .. ", on an unknown land " .. plain)`,
});

run('a day ends with the doodles of what it held, the most present first, three at most', {
  pre: THREE_DAYS,
  body: `local picked = ns.DoodlesOf({ { kind = "boss" }, { kind = "death" }, { kind = "death" }, { kind = "quest" }, { kind = "quest" }, { kind = "zone" }, { kind = "level" } }, 3)
local order = table.concat(picked, ",")
local none = #ns.DoodlesOf({ { kind = "loot" } }, 3)
SkaldAPI.OpenEntry(SkaldCharDB.entries[3])
local drawn = ""
for _, side in ipairs(SkaldFrame.sides) do
  for _, t in ipairs(rawget(side, "doodles") or {}) do if rawget(t, "_shown") then drawn = drawn .. rawget(t, "_tex") end end
end
RES = (order == "skull,sword,map" and none == 0 and drawn:find("dd_skull", 1, true)) and "ok"
  or ("order " .. order .. ", loot only " .. none .. ", drawn " .. tostring(drawn))`,
});

run('a looser page density spreads a long day over more pages, and the command tells the choice', {
  pre: SAVED('{' + Array.from({ length: 90 }, (_, i) => `{ t = ${1792000000 + i * 60}, kind = "quest", arg = "Q${i}", zone = "Darkshore", zm = 1439, m = 1439, x = 0.4, y = 0.4, idx = 1, tier = 1 }`).join(',') + '}'),
  body: `SkaldAPI.OpenEntry(SkaldCharDB.entries[1])
SlashCmdList.SKALD("density compact")
local compact = SkaldFrame:PageCount()
SlashCmdList.SKALD("density airy")
local airy = SkaldFrame:PageCount()
SlashCmdList.SKALD("density nonsense")
RES = (compact < airy and SkaldDB.density == "airy") and "ok" or ("compact " .. compact .. " airy " .. airy .. " chosen " .. tostring(SkaldDB.density))`,
});

run('the density keeps room for the doodles in each choice, ignores a command that only starts like it, and an unknown value reads as comfy', {
  body: `local bad
for _, key in ipairs({ "compact", "comfy", "airy" }) do
  SlashCmdList.SKALD("density " .. key)
  local d = ns.DensityCfg()
  local band = ns.DensityBand()
  if key ~= "compact" and band - 11 - 10 < math.ceil(48 * d.doodle) then bad = key .. " band " .. band end
end
SlashCmdList.SKALD("density densityairy")
SlashCmdList.SKALD("density compact")
SlashCmdList.SKALD("densityairy")
local kept = SkaldDB.density
SkaldDB.density = "bogus"
local cfg = ns.DensityCfg()
RES = (not bad and kept == "compact" and cfg.fill == 0.92) and "ok" or ("band " .. tostring(bad) .. " kept " .. tostring(kept) .. " fill " .. tostring(cfg.fill))`,
});

run('every doodle of a day lies inside the column and the room above the quill, whatever the density, the count and the day', {
  body: `local bad
for _, scale in ipairs({ 0.85, 1, 1.3 }) do
  for count = 1, 4 do
    for day = 1, 12 do
      for _, room in ipairs({ 48, 63, 90 }) do
        for i = 1, count do
          local size, x, drop = ns.DoodleSpot(i, count, day, room, scale)
          if size < 1 or x < 0 or x + size > SkaldAPI.CW + 0.001 or drop < 0 or drop + size > room + 0.001 then
            bad = bad or ("scale " .. scale .. " count " .. count .. " day " .. day .. " room " .. room .. " i " .. i .. " size " .. size .. " x " .. x .. " drop " .. drop)
          end
        end
      end
    end
  end
end
RES = bad or "ok"`,
});

run('the long-haul goals of version 4 come quietly to an old diary that is already past them, and the days with a page are counted', {
  pre: SAVED('{ { t = 1792000000, kind = "zone", arg = "Elwynn Forest", zone = "Elwynn Forest", idx = 1 }, { t = 1792003600, kind = "zone", arg = "Westfall", zone = "Westfall", idx = 1 }, { t = 1792090000, kind = "zone", arg = "Duskwood", zone = "Duskwood", idx = 1 } }',
    'version = 99, goalsInit = true, goalsVer = 3, goals = {}, stats = { counts = { quest = 1600, kill = 12000 }, deathZones = {}, tiers = {}, played = 1, first = 1 }'),
  body: `local g = SkaldCharDB.goals
local f = ns.GoalFacts()
local quiet = g.quests800 and g.quests800.retro and g.quests1500 and g.quests1500.retro and g.kills10000 and g.kills10000.retro
local top = 0
for _, x in ipairs(ns.GoalList) do if x.id == "days365" then top = x.target end end
local newPages = 0
for _, x in ipairs(SkaldCharDB.entries) do
  if x.kind == "goal" and (tostring(x.arg):find("^quests") or tostring(x.arg):find("^kills") or tostring(x.arg):find("^days")) and x.arg ~= "quests50" and x.arg ~= "quests150" and x.arg ~= "quests400" and x.arg ~= "kills500" and x.arg ~= "kills2500" then newPages = newPages + 1 end
end
RES = (newPages == 0 and quiet and not g.quests3000 and not g.days7 and f.days >= 2 and top == 365
  and ns.GoalTitle(2300) ~= ns.GoalTitle(750)) and "ok" or ("newPages=" .. newPages .. " quiet=" .. tostring(quiet) .. " days=" .. tostring(f.days))`,
});

run('shared footers: Journeys, Saga, PvP and Chronicle show Arabic folios and laurels, in both paper themes', {
  body: `local cover=btn("Cover");cover._OnClick(cover)
local win=_G.SkaldFrame
win:Show()
ns.Pvp.Command("demo");ns.ChronicleTab.Command("demo")
local left,right=win.footers[1],win.footers[2]
local pos=left._pt
local function check(section)
 win:ShowSection(section,true)
 assert(win.footers[1]==left and win.footers[2]==right,"footer rebuilt for "..section)
 local visible=section=="days" or section=="saga" or section=="chronicle" or section=="pvp"
 assert(left:IsShown()==visible and right:IsShown()==visible,"wrong footer visibility in "..section)
 assert(left.number:GetText():match("^%d+$") and right.number:GetText():match("^%d+$"),"mixed numeral formats in "..section)
 assert(tonumber(right.number:GetText())==tonumber(left.number:GetText())+1,"folios are not consecutive in "..section)
 assert(left.page%2==1 and right.page%2==0 and left.total==right.total,"inconsistent page state in "..section)
 assert(left._pt[1]==pos[1] and left._pt[2]==pos[2] and left._pt[3]==pos[3]
   and right._pt[1]==pos[1] and right._pt[2]==pos[2] and right._pt[3]==pos[3],"footer height differs in "..section)
 assert(left.laurelL._tex:find("ui_laurel_l",1,true) and right.laurelR._tex:find("ui_laurel_r",1,true),"ornament differs in "..section)
end
local sections={"cover","index","days","search","bard","goals","cartographer","pvp","chronicle","saga","pets","map","settings"}
for _,section in ipairs(sections) do check(section) end
local n=0
for _,t in ipairs(TEXTURES) do if type(t._tex)=="string" and t._tex:find("ui_laurel_",1,true) then n=n+1 end end
assert(n==4,"private footer ornaments remain: "..n)
local light={left.number:GetTextColor()}
ns.SetDarkMode(true)
for _,section in ipairs(sections) do check(section) end
local dark={left.number:GetTextColor()}
assert(light[1]~=dark[1] or light[2]~=dark[2] or light[3]~=dark[3],"folio ink did not follow paper theme")
ns.SetDarkMode(false);check("cover")
assert(not left:IsShown() and not right:IsShown(),"cover retained decorative folios")
assert(SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('shared footers: content filters and local page changes update folios and corners without reopening the section', {
  body: `btn("Cover")._OnClick(btn("Cover"))
local win=_G.SkaldFrame
win:Show()
local prev,nextB
for _,f in ipairs(frames) do if rawget(f,"cornerSide")=="l" then prev=f elseif rawget(f,"cornerSide")=="r" then nextB=f end end
win:ShowSection("map",true)
assert(prev:IsShown() and nextB:IsShown() and not prev:IsEnabled() and not nextB:IsEnabled(),"single-spread corners differ")
nextB._OnClick(nextB)
assert(win:GetView()=="map","inactive corner left its section")
win:ShowSection("settings",true);nextB._OnClick(nextB)
assert(win.footers[1].number:GetText()=="3" and win.footers[2].number:GetText()=="4","settings use old Roman folios")
assert(not win.footers[1]:IsShown(),"settings exposed decorative page numbers")
win:ShowSection("bard",true);nextB._OnClick(nextB)
assert(win.footers[1].page==3,"Bard page not reflected")
assert(not win.footers[1]:IsShown(),"Bard exposed decorative page numbers")
local bardPanel
for _,f in ipairs(frames) do if rawget(f,"sideItems") then bardPanel=f end end
bardPanel.sideItems.A._OnClick(bardPanel.sideItems.A)
assert(win.footers[1].page==1 and not prev:IsEnabled(),"Bard filter left stale footer")
SkaldCharDB.entries={}
for i=1,18 do SkaldCharDB.entries[i]={t=NOW-i,kind="note",arg="unique footer needle",idx=1} end
win:ShowSection("search",true)
local p
for _,f in ipairs(frames) do if rawget(f,"searchBox") then p=f end end
p.searchBox:SetText("unique footer needle");p.searchBox._OnTextChanged(p.searchBox,true);runTimers()
assert(nextB:IsEnabled() and win.footers[1].total==6,"search did not enable its next corner")
assert(not win.footers[1]:IsShown(),"search exposed decorative page numbers")
nextB._OnClick(nextB)
assert(win.footers[1].page==3,"search did not advance common folios")
p.searchBox:SetText("no such phrase at all");p.searchBox._OnTextChanged(p.searchBox,true);runTimers()
assert(win.footers[1].page==1 and win.footers[1].total==2 and not nextB:IsEnabled() and not prev:IsEnabled(),"empty results retained old pagination")
assert(SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('a long category of goals goes over more pages: the corners of the book turn them and stay inside the range', {
  body: `local tab = btn("Deeds")
tab._OnClick(tab)
for i = #frames, 1, -1 do local f = frames[i]; local c = rawget(f, "cat"); if c and c.key == "war" and f._OnClick then f._OnClick(f); break end end
local win=_G.SkaldFrame
local function label() return win.footers[1].number:GetText() end
local first = label()
local prev, nextB
for _, f in ipairs(frames) do
  if rawget(f,"cornerSide")=="l" then prev=f elseif rawget(f,"cornerSide")=="r" then nextB=f end
end
if not (prev and nextB) then RES = "corners not found" else
nextB._OnClick(nextB); nextB._OnClick(nextB); nextB._OnClick(nextB)   -- past the last page: it stays on it
local last = label()
prev._OnClick(prev)
RES = (first == "1" and last == "5" and label() == "3" and win.footers[1].total==6) and "ok" or ("first " .. tostring(first) .. " last " .. tostring(last) .. " back " .. tostring(label()))
end`,
});

const FACT_PRE = `function GetQuestID() return 102 end; C_QuestLog.GetQuestDifficultyLevel = function() return 20 end`;
const FACT_HELP = `local function turn(money) NOW = NOW + 60; fire("QUEST_COMPLETE"); fire("QUEST_TURNED_IN", 102, 5000, money or 0); runTimers()
  local e; for i = #SkaldCharDB.entries, 1, -1 do if SkaldCharDB.entries[i].kind == "quest" then e = SkaldCharDB.entries[i]; break end end
  return e end
local function level(n) C_QuestLog.GetQuestDifficultyLevel = function() return n end end`;

run('a quest page tells one more thing only when it is true: the first of the day, a fat purse, a quest far above or below, a long absence, a fall, the tenth', {
  pre: FACT_PRE,
  body: `${FACT_HELP}
local got = {}
local function note(name, e, key, value) if e.xk ~= key or e.xv ~= value then got[#got + 1] = name .. "=" .. tostring(e.xk) .. "/" .. tostring(e.xv) end end
note("first", turn(0), "first", nil)
note("rich", turn(25000), "rich", 2)
level(30); note("above", turn(0), "above", 10)
level(5); note("below", turn(0), "below", 15)
level(20); note("plain", turn(0), nil, nil)
NOW = NOW + 3 * 86400; note("back", turn(0), "back", nil)
table.insert(SkaldCharDB.entries, { t = NOW + 30, kind = "death", arg = "x", zone = "Elwynn Forest", idx = 1 }); NOW = NOW + 30
note("fallen", turn(0), "fallen", nil)
SkaldCharDB.days[SkaldCharDB.today].q = 9; NOW = NOW + 4000
note("tenth", turn(0), "milestone", 10)
local e = turn(25000); local shown = SkaldAPI.Render(e)
RES = (#got == 0 and not shown:find("{", 1, true)) and "ok" or table.concat(got, " ")`,
});

run('the extra sentence of a quest page is told after the main one, and a page without it reads as it always did', {
  pre: FACT_PRE,
  body: `${FACT_HELP}
local e = turn(0)
local plain = SkaldAPI.Render({ kind = "quest", arg = "Q", tier = 1, idx = 1, t = NOW, npc = "Bob" })
local base = SkaldAPI.Render({ kind = "quest", arg = "Q", tier = 1, idx = 1, t = NOW, npc = "Bob", xk = "first", xi = 1 })
local pool = ns.LOCALES.enUS.phrases.fact_first
RES = (base == plain .. " " .. pool[1] and plain ~= base) and "ok" or (plain .. " || " .. base)`,
});

run('thirty quests that all have something to tell: no key twice among three pages, no phrase twice among five of its key', {
  pre: FACT_PRE,
  body: `${FACT_HELP}
level(40)
local keys, per, bad = {}, {}, nil
for i = 1, 60 do
  local e = turn(30000)
  keys[#keys + 1] = e.xk or "-"
  if e.xk then
    local list = per[e.xk] or {}; per[e.xk] = list
    for j = math.max(1, #list - 4), #list do if list[j] == e.xi then bad = bad or (e.xk .. " repeats phrase " .. e.xi .. " at page " .. i) end end
    list[#list + 1] = e.xi
  end
end
for i = 1, #keys do
  for j = i + 1, math.min(i + 2, #keys) do if keys[i] ~= "-" and keys[i] == keys[j] then bad = bad or ("key " .. keys[i] .. " at " .. i .. " and " .. j) end end
end
local told = 0; for _, k in ipairs(keys) do if k ~= "-" then told = told + 1 end end
RES = (not bad and told >= 15) and "ok" or (bad or ("only " .. told .. " told: " .. table.concat(keys, ",")))`,
});

// The cap on pages (5000) lets the oldest go, but never a favourite or a note, and never the progress the goals read.
const CAP_PRE = (mark) => `local es = {}
for i = 1, 5000 do es[i] = { t = NOW - (5001 - i) * 60, zone = "Z", kind = "zone", arg = "e" .. i, idx = 1 } end
${mark}
${SAVED('es', 'retentionAccepted = true,')}`;
const has = `local function has(arg) for _, e in ipairs(SkaldCharDB.entries) do if e.arg == arg then return true end end return false end`;

run('at the cap a favourite and a note stay while the plain pages go, oldest first', {
  pre: CAP_PRE('es[1].fav = true; es[2].kind = "note"'),
  body: `${has}
SkaldAPI.AddEntry("zone", "new")
RES = (#SkaldCharDB.entries == 5000 and has("e1") and has("e2") and not has("e3") and has("new")) and "ok"
  or ("n=" .. #SkaldCharDB.entries .. " e1=" .. tostring(has("e1")) .. " e2=" .. tostring(has("e2")) .. " e3=" .. tostring(has("e3")))`,
});

run('when only favourites and notes are left the diary grows past the cap and loses nothing', {
  pre: CAP_PRE('for i = 1, 5000 do if i % 2 == 0 then es[i].fav = true else es[i].kind = "note" end end'),
  body: `${has}
SkaldAPI.AddEntry("zone", "new")
SkaldAPI.AddEntry("zone", "newer")
local all = true
for i = 1, 5000 do if not has("e" .. i) then all = false end end
RES = (all and #SkaldCharDB.entries >= 5000) and "ok" or ("lost some, n=" .. #SkaldCharDB.entries)`,
});

run('a note written at the cap lets an older plain page go and the book redraws', {
  pre: CAP_PRE('es[1].fav = true'),
  body: `${has}
local rev = ns.layoutRev or 0
ns.InsertNote(NOW - 30, "Z", "hello")
local note = false
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "note" and e.arg == "hello" then note = true end end
RES = (#SkaldCharDB.entries == 5000 and note and has("e1") and not has("e2") and (ns.layoutRev or 0) > rev) and "ok"
  or ("n=" .. #SkaldCharDB.entries .. " note=" .. tostring(note) .. " e2=" .. tostring(has("e2")))`,
});

run('goal progress counted from pages does not shrink when those pages leave the cap', {
  pre: CAP_PRE(`es[1].kind, es[1].cend = "quest", 3
es[2].kind, es[2].tries = "boss", 1
es[3].kind = "reunion"
es[4].kind, es[4].sub = "tame", "level"
es[5].kind = "guild"`),
  body: `local f0 = ns.GoalFacts()
for i = 1, 8 do SkaldAPI.AddEntry("zone", "n" .. i) end
local f1 = ns.GoalFacts()
local gone = true
for _, e in ipairs(SkaldCharDB.entries) do if e.arg == "e1" or e.arg == "e5" then gone = false end end
local ok = gone and f0.chains >= 1 and f0.hardBoss >= 1 and f0.reunions >= 1 and f0.petLevel >= 1 and f0.guild == 1
  and f1.chains == f0.chains and f1.hardBoss == f0.hardBoss and f1.reunions == f0.reunions and f1.petLevel == f0.petLevel and f1.guild == 1
RES = ok and "ok" or ("gone=" .. tostring(gone) .. " chains " .. f0.chains .. "->" .. f1.chains .. " reunions " .. f0.reunions .. "->" .. f1.reunions)`,
});

run('days written count distinct dates once, a note counts, and a date that left the cap still counts', {
  pre: CAP_PRE(''),
  body: `local d0 = ns.GoalFacts().days
ns.InsertNote(NOW - 90, "Z", "same day")
local d1 = ns.GoalFacts().days
ns.InsertNote(NOW - 40 * 86400, "Z", "another day")
local d2 = ns.GoalFacts().days
ns.InsertNote(NOW - 40 * 86400 + 5, "Z", "that day again")
local d3 = ns.GoalFacts().days
for i = 1, 20 do SkaldAPI.AddEntry("zone", "n" .. i) end
local d4 = ns.GoalFacts().days
RES = (d1 == d0 and d2 == d0 + 1 and d3 == d2 and d4 >= d3) and "ok" or (d0 .. "," .. d1 .. "," .. d2 .. "," .. d3 .. "," .. d4)`,
});

run('running the progress migration again neither doubles nor lowers anything', {
  pre: CAP_PRE(`es[1].kind, es[1].cend = "quest", 3; es[2].kind = "reunion"
`),
  body: `local s = SkaldCharDB.stats
local a = { s.chains, s.reunions, s.daysN, s.sv }
s.sv = nil
ns.MigrateStats(SkaldCharDB)
ns.MigrateStats(SkaldCharDB)
local b = { s.chains, s.reunions, s.daysN, s.sv }
local ok = a[1] == 1 and a[2] == 1 and (a[4] or 0) >= 1 and a[1] == b[1] and a[2] == b[2] and a[3] == b[3] and b[4] == a[4]
-- a higher figure already kept is not lowered by a smaller count of the pages left
s.sv = nil; s.chains = 50
ns.MigrateStats(SkaldCharDB)
RES = (ok and s.chains == 50) and "ok" or (table.concat(a, ",") .. " | " .. table.concat(b, ",") .. " chains=" .. s.chains)`,
});

run('clearing the diary zeroes the progress, and restoring an archived diary brings its progress back', {
  pre: `local es = {}
for i = 1, 5 do es[i] = { t = NOW - i * 86400, zone = "Z", kind = "quest", arg = "q" .. i, idx = 1, tier = 1, cend = 3 } end
SkaldCharDB = { entries = es, visited = {}, flags = {}, guid = "OLD" }`,
  body: `local before = ns.GoalFacts().chains
local back = ns.RestoreLatestArchive()
local restored = ns.GoalFacts().chains
ns.ResetJournal(SkaldCharDB)
local f = ns.GoalFacts()
RES = (before == 0 and back and restored == 5 and f.chains == 0 and f.days == 0 and (SkaldCharDB.stats.sv or 0) >= 1) and "ok"
  or ("before=" .. before .. " back=" .. tostring(back) .. " restored=" .. restored .. " after=" .. f.chains .. "/" .. f.days)`,
});


// The backup: the whole diary as text, in parts, and its restoring. Anything that goes wrong must leave the diary as it was.
const BK_PRE = `local es = {}
for i = 1, 40 do es[i] = { t = NOW - (41 - i) * 3600, zone = "Elwynn Forest", kind = "zone", arg = "e" .. i, idx = 1, x = 0.41234567891234, y = 1 / 3 } end
local q, bar, nl, quote, bs, caret = string.char(34), string.char(124), string.char(10), string.char(34), string.char(92), string.char(94)
es[3].kind = "note"
es[3].arg = "Pipe " .. bar .. " accents " .. string.char(195, 167, 195, 163) .. " " .. string.char(230, 151, 165) .. " quote " .. quote .. " slash " .. bs .. " caret " .. caret .. " line1" .. nl .. "line2 SKALDBACKUP1" .. caret .. "x"
es[4].fav, es[4].favNote = true, "my note"
es[5].kind, es[5].qtype, es[5].cend, es[5].tier = "quest", false, 3, 2
SkaldCharDB = { entries = es, visited = { Elwynn = true }, flags = {}, guid = "P1", version = 3,
  pets = { Rex = { fam = "Wolf", lvl = 5 } }, companions = { Bob = { n = 2, pz = false } },
  goals = { first = { t = 100, retro = true } }, taxi = { [1] = true, ["Stormwind"] = true }, skills = { Mining = 5 }, skillsInit = true,
  futureThing = { a = 1, [7] = "seven", list = { 1, 2, 3 } },
  previous = { { guid = "A", t = 1, entries = { { t = 1, kind = "zone" } } }, { guid = "B", t = 2, entries = { { t = 2, kind = "zone" } } }, { guid = "C", t = 3, entries = { { t = 3, kind = "zone" } } } } }`;
const BK = `local B = ns.Backup
local function snap() return B.Serialize(SkaldCharDB) end
local function part(b, i) return b.parts[i] end
local function importAll(parts) local imp = B.NewImport(); for _, p in ipairs(parts) do B.Add(imp, p) end; return imp end
local function noteOf(state) for _, e in ipairs(state.entries) do if e.kind == "note" then return e.arg end end end
local function bodyOf(p) return p:match("^[^\\n]*\\n(.*)$") end
local function headerOf(p) return p:match("^([^\\n]*)\\n") end`;

run('a backup comes back as the same diary, key by key and type by type, with the special characters kept', {
  pre: BK_PRE,
  body: `${BK}
local b = B.Build()
local want = B.Serialize(B.Capture(SkaldCharDB))
local imp = importAll(b.parts)
local cand, code, why = B.Finish(imp)
if not cand then RES = "finish: " .. tostring(code) .. " " .. tostring(why); return end
local got = B.Serialize(cand.state)
local st = cand.state.stats
local keysOk = cand.state.futureThing[7] == "seven" and cand.state.taxi[1] == true and cand.state.taxi.Stormwind == true
  and type(next(st.dayset)) == "string" and cand.state.entries[5].qtype == false and cand.state.entries[1].x == SkaldCharDB.entries[1].x
  and cand.state.entries[1].y == SkaldCharDB.entries[1].y and cand.state.companions.Bob.pz == false
local note = noteOf(cand.state) == noteOf(B.Capture(SkaldCharDB))
local ascii = true
for _, p in ipairs(b.parts) do if p:find("[^\\n\\32-\\126]") or p:find(string.char(124), 1, true) then ascii = false end end
local excluded = cand.state.previous == nil and cand.state.restoreUndo == nil
local detail = {}
for _, k in ipairs({ "futureThing", "taxi", "stats", "petNow", "pets", "companions", "entries", "goals" }) do detail[#detail + 1] = k .. "=" .. tostring(SkaldCharDB[k] ~= nil and B.Serialize(cand.state[k]) == B.Serialize(SkaldCharDB[k])) end
detail[#detail + 1] = "dayset=" .. type(next(st.dayset)) .. " q=" .. tostring(cand.state.entries[5].qtype) .. " x=" .. tostring(cand.state.entries[1].x == SkaldCharDB.entries[1].x) .. " t1=" .. tostring(cand.state.taxi[1]) .. " ft7=" .. tostring(cand.state.futureThing[7])
RES = (got == want and keysOk and note and ascii and excluded and cand.meta.count == #SkaldCharDB.entries) and "ok"
  or ("same=" .. tostring(got == want) .. " keys=" .. tostring(keysOk) .. " note=" .. tostring(note) .. " ascii=" .. tostring(ascii) .. " excl=" .. tostring(excluded) .. " " .. table.concat(detail, " "))`,
});

run('parts can come in any order, with Windows line ends, several at once, and are collected until all are there', {
  pre: BK_PRE,
  body: `${BK}
B.PART_LIMIT = 300
local b = B.Build()
if #b.parts < 4 then RES = "too few parts: " .. #b.parts; return end
local imp = B.NewImport()
for i = #b.parts, 2, -1 do
  local r = B.Add(imp, b.parts[i]:gsub("\\n", "\\r\\n"))
  if not r[1].ok then RES = "part " .. i .. ": " .. tostring(r[1].code); return end
end
local missing = B.Missing(imp)
local c1, code1 = B.Finish(imp)
local r = B.Add(imp, b.parts[1] .. "\\r\\n\\r\\n")
local c2 = B.Finish(imp)
-- all of them pasted in one go
local imp2 = B.NewImport()
local rs = B.Add(imp2, table.concat(b.parts, "\\n\\n"))
local c3 = B.Finish(imp2)
RES = (#missing == 1 and missing[1] == 1 and c1 == nil and code1 == "missing" and r[1].ok and c2 and #rs == #b.parts and c3
  and B.Serialize(c3.state) == B.Serialize(B.Capture(SkaldCharDB))) and "ok" or ("missing=" .. #missing .. " code=" .. tostring(code1) .. " parts=" .. #rs)`,
});

run('a missing, repeated, foreign, changed, cut or unrelated part is refused and never used', {
  pre: BK_PRE,
  body: `${BK}
B.PART_LIMIT = 300
local b = B.Build()
local before = snap()
local imp = B.NewImport()
local bad = {}
local function expect(label, r, code) if r[1].ok or r[1].code ~= code then bad[#bad + 1] = label .. "=" .. tostring(r[1].code) end end
B.Add(imp, b.parts[1])
expect("dup", B.Add(imp, b.parts[1]), "dup")
-- the same number with other content, its own checksum right: refused as a conflict
local h, body = headerOf(b.parts[1]), bodyOf(b.parts[1])
local f = {}; for x in (h .. "^"):gmatch("([^%^]*)%^") do f[#f + 1] = x end
local other = body:sub(1, -2) .. (body:sub(-1) == "a" and "b" or "a")
f[13], f[14] = tostring(#other), tostring(B.Checksum(other))
expect("conflict", B.Add(imp, table.concat(f, "^") .. "\\n" .. other), "conflict")
-- a changed letter, a cut part, an empty body
local p2 = b.parts[2]
local flipped = p2:sub(1, -2) .. (p2:sub(-1) == "a" and "b" or "a")
expect("changed", B.Add(imp, flipped), "badpart")
expect("cut", B.Add(imp, p2:sub(1, -20)), "badpart")
expect("nobody", B.Add(imp, headerOf(p2)), "notbackup")
-- another backup (one more page): the header says the whole is not the same
SkaldCharDB.entries[#SkaldCharDB.entries + 1] = { t = NOW, zone = "Z", kind = "zone", arg = "late", idx = 1 }
local b2 = B.Build()
expect("foreign", B.Add(imp, b2.parts[2]), "other")
SkaldCharDB.entries[#SkaldCharDB.entries] = nil
-- unrelated text
expect("text", B.Add(imp, "hello"), "notbackup")
expect("empty", B.Add(imp, ""), "notbackup")
expect("lua", B.Add(imp, "os.exit(1) SKALDBACKUP1"), "notbackup")
expect("header only", B.Add(imp, "SKALDBACKUP1^a^b"), "notbackup")
expect("short header", B.Add(imp, "SKALDBACKUP1^a^b" .. string.char(10) .. "body"), "badpart")
expect("newer", B.Add(imp, (p2:gsub("^SKALDBACKUP1", "SKALDBACKUP2"))), "newer")
local cand = B.Finish(imp)
RES = (#bad == 0 and cand == nil and B.Received(imp) == 1 and snap() == before) and "ok" or (table.concat(bad, " ") .. " got=" .. B.Received(imp))`,
});

run('a payload that is damaged inside, however well wrapped, is refused before anything is touched', {
  pre: BK_PRE,
  body: `${BK}
local good = B.Capture(SkaldCharDB)
local before = snap()
local function mine(state, override) return B.BuildFrom(state, override) end
local function copy() local c = {}; for k, v in pairs(good) do c[k] = v end; return c end
local bad = {}
local function refuse(label, state, override)
  local cand, code, why = B.Finish(importAll(mine(state, override).parts))
  if cand then bad[#bad + 1] = label end
end
local s1 = copy(); s1.entries = "not pages"; refuse("entries type", s1)
local s2 = copy(); s2.entries = { { t = 1, kind = "zone" }, { kind = "zone" } }; refuse("no t", s2)
local s3 = copy(); s3.entries = { { t = 1 } }; refuse("no kind", s3)
local s4 = copy(); s4.stats = "x"; refuse("stats type", s4)
local s5 = copy(); s5.guid = nil; refuse("no guid", s5)
local s6 = copy(); s6.previous = {}; refuse("excluded key", s6)
local s7 = copy(); s7.version = "three"; refuse("version type", s7)
local s8 = copy(); s8.entries = { [1] = { t = 1, kind = "zone" }, [3] = { t = 2, kind = "zone" } }; refuse("holes", s8)
refuse("count lies", copy(), { count = 999 })
refuse("period lies", copy(), { first = 1 })
refuse("guid lies", copy(), { guid = "OTHER" })
local deep = copy(); local node = deep; for i = 1, 20 do node.x = {}; node = node.x end
local okDeep = pcall(B.Serialize, deep)
local function bare(text) local v, err = B.Deserialize(text); return v == nil and err end
local inputs = { "", "[", "[]]", "{" .. string.char(34) .. "a" .. string.char(34) .. "}", "n12", "nnan;", "n1e999;", "n-;", "n0x10;", "q",
  "{n1;n1;n1;n2;}", "{[]t}", "[tt", string.char(34) .. "abc", string.char(34) .. "a" .. string.char(92) .. "zz" .. string.char(34), string.char(34) .. "a" .. string.char(92) .. string.char(34),
  "[[[[[[[[[[[[[[[[[[[[]]]]]]]]]]]]]]]]]]]]", "t t" }
for _, text in ipairs(inputs) do if not bare(text) then bad[#bad + 1] = "parsed: " .. text end end
RES = (#bad == 0 and not okDeep and snap() == before) and "ok" or (table.concat(bad, " | ") .. " deepSaved=" .. tostring(okDeep))`,
});

run('only the character a backup came from can restore it, and a refusal leaves the diary as it was', {
  pre: BK_PRE,
  body: `${BK}
local state = B.Capture(SkaldCharDB)
state.guid = "SOMEONE-ELSE"
local cand = B.Finish(importAll(B.BuildFrom(state).parts))
local before = snap()
local ok, why = B.Apply(cand)
RES = (cand and B.CanRestore(cand.meta) == false and ok == false and why == "wrong character" and snap() == before) and "ok"
  or ("cand=" .. tostring(cand) .. " ok=" .. tostring(ok) .. " why=" .. tostring(why))`,
});

run('restoring replaces the diary, keeps the old one whole as the undo copy, and does not touch the archive of three', {
  pre: BK_PRE,
  body: `${BK}
local b = B.Build()
local backedUp = B.Serialize(B.Capture(SkaldCharDB))
local cand = B.Finish(importAll(b.parts))
local archiveBefore = B.Serialize(SkaldCharDB.previous)
-- the diary moves on after the backup
SkaldAPI.AddEntry("zone", "after the backup")
SkaldCharDB.pets.Rex = nil
SkaldCharDB.futureThing = nil
local moved = B.Serialize(B.Capture(SkaldCharDB))
local movedCount = #SkaldCharDB.entries
local ok = B.Apply(cand)
local now = SkaldCharDB
local function same(key, a, c) return a[key] ~= nil and c[key] ~= nil and B.Serialize(a[key]) == B.Serialize(c[key]) end
local kept = true
for _, key in ipairs({ "entries", "stats", "visited", "pets", "companions", "goals", "taxi", "futureThing", "guid", "version" }) do
  if not same(key, now, cand.state) then kept = false end
end
local afresh = next(now.flags) == nil and now.days == nil and now.today == nil and now.skills == nil and now.skillsInit == nil
local undo = B.UndoInfo()
local undoOk = undo and undo.count == movedCount and B.Serialize(undo.state) == moved
RES = (ok and kept and afresh and undoOk and B.Serialize(now.previous) == archiveBefore and #now.previous == 3 and now.restoreUndo ~= nil
  and now.futureThing and now.pets.Rex) and "ok"
  or ("ok=" .. tostring(ok) .. " kept=" .. tostring(kept) .. " afresh=" .. tostring(afresh) .. " undo=" .. tostring(undoOk))`,
});

run('undo brings the earlier diary back and sets the one replaced in its place; a second restore replaces the undo copy', {
  pre: BK_PRE,
  body: `${BK}
local parts = B.Build().parts
local function fresh() return B.Finish(importAll(parts)) end
SkaldAPI.AddEntry("zone", "after the backup")
local expectedMoved = B.Capture(SkaldCharDB)
ns.ReadAfresh(expectedMoved)
local moved = B.Serialize(expectedMoved)
B.Apply(fresh())
local restored = B.Serialize(B.Capture(SkaldCharDB))
local ok1 = B.Undo()
local afterUndo = B.Serialize(B.Capture(SkaldCharDB))
local ok2 = B.Undo()
local afterRedo = B.Serialize(B.Capture(SkaldCharDB))
-- another restore: the undo copy is now the diary it replaced
B.Apply(fresh())
SkaldAPI.AddEntry("zone", "more")
local third = B.Serialize(B.Capture(SkaldCharDB))
local used = fresh()
B.Apply(used)
local undo = B.UndoInfo()
local thirdKept = undo and B.Serialize(undo.state) == third
local twice, whyTwice = B.Apply(used)       -- a candidate is put in place once
-- another character's undo copy is never brought back
SkaldCharDB.restoreUndo.state.guid = "SOMEONE-ELSE"
local before = snap()
local ok3, why3 = B.Undo()
RES = (ok1 and ok2 and afterUndo == moved and afterRedo == restored and thirdKept
  and twice == false and whyTwice == "already used" and not ok3 and why3 == "wrong character" and snap() == before) and "ok"
  or ("undo=" .. tostring(afterUndo == moved) .. " redo=" .. tostring(afterRedo == restored) .. " third=" .. tostring(thirdKept) .. " twice=" .. tostring(twice))`,
});

run('if the restore fails half-way the diary and the undo copy are put back as they were', {
  pre: BK_PRE,
  body: `${BK}
local parts = B.Build().parts
SkaldAPI.AddEntry("zone", "after the backup")
B.Apply(B.Finish(importAll(parts)))           -- one undo copy exists
SkaldAPI.AddEntry("zone", "later")
local before = snap()
local original = ns.ReadAfresh
ns.ReadAfresh = function() error("boom") end
local ok, why = B.Apply(B.Finish(importAll(parts)))
ns.ReadAfresh = original
RES = (ok == false and tostring(why):find("boom") and snap() == before) and "ok" or ("ok=" .. tostring(ok) .. " why=" .. tostring(why) .. " same=" .. tostring(snap() == before))`,
});

run('the windows: parts pasted into the restore box are checked, the button waits for all of them, and the question restores', {
  pre: BK_PRE,
  body: `${BK}
B.PART_LIMIT = 400
local b = B.Build()
local backedUp = B.Serialize(B.Capture(SkaldCharDB))
local exp = B.ShowExport()
local f = B.ShowRestore()
local function paste(text) f.edit:SetText(text); f.edit._OnTextChanged(f.edit, true) end
local log = {}
for i = 1, #b.parts - 1 do paste(b.parts[i]); log[#log + 1] = tostring(f.status._text):sub(1, 60) end
local waiting = f.restoreButton._enabled ~= true
paste(b.parts[1])      -- a repeat: said, harmless
paste(b.parts[#b.parts])
SkaldAPI.AddEntry("zone", "after the backup")
f.restoreButton._OnClick(f.restoreButton)
local asked = __popup == "SKALD_BACKUP_RESTORE"
StaticPopupDialogs["SKALD_BACKUP_RESTORE"].OnAccept()
RES = (exp and waiting and asked and B.Serialize(SkaldCharDB.entries) == B.Serialize(B.Finish(importAll(b.parts)).state.entries)) and "ok"
  or ("exp=" .. tostring(exp ~= nil) .. " waiting=" .. tostring(waiting) .. " asked=" .. tostring(asked) .. " status=" .. tostring(f.status._text) .. " | " .. log[1] .. " | " .. log[2])`,
});

// Search in the book ---------------------------------------------------------------------------------------------
const SEARCH_PAGES = `local R = ns.Search
local DAY = 86400
local es = {
  { t = NOW - 400 * DAY, kind = "quest", arg = "Old Debt", zone = "Elwynn Forest", m = false, idx = 1, tier = 1 },
  { t = NOW - 20 * DAY, kind = "quest", arg = "Miss\\195\\163o dos Fantasmas", zone = "Elwynn Forest", m = false, idx = 1, tier = 1 },
  { t = NOW - 10 * DAY, kind = "quest", arg = "Wanted: Jai'vhanel", q = 77, zone = "Darkshore", m = 1439, idx = 1, tier = 1, npc = "Thaelrin" },
  { t = NOW - 5 * DAY, kind = "note", arg = "Lembrei da Ponte de Ferro", zone = "Elwynn Forest", m = false, fav = true },
  { t = NOW - 3 * DAY, kind = "quest", arg = "Plain Task", zone = "Elwynn Forest", m = false, idx = 1, tier = 1, fav = true, favNote = "remember the Hatchet" },
  { t = NOW - 1 * DAY, kind = "zone", arg = "Elwynn Forest", zone = "Elwynn Forest", m = false, idx = 1 },
}
local function ids(list) local o = {} for i, e in ipairs(list) do for j, x in ipairs(es) do if x == e then o[#o + 1] = j end end end return table.concat(o, ",") end
`;

run('search finds a page by its story, place, giver, note and favourite note, ignoring capitals and accents', {
  pre: SAVED('{}'),
  body: `${SEARCH_PAGES}
local a = ids((R.Run(es, "JAI'VHANEL")))
local b = ids((R.Run(es, "missao fantasmas")))
local c = ids((R.Run(es, "PONTE ferro")))
local d = ids((R.Run(es, "ponte zzz")))
local e = ids((R.Run(es, "hatchet")))
local f = ids((R.Run(es, "darkshore")))
local g = ids((R.Run(es, "thaelrin")))
RES = (a == "3" and b == "2" and c == "4" and d == "" and e == "5" and f == "3" and g == "3") and "ok"
  or ("jai=" .. a .. " missao=" .. b .. " ponte=" .. c .. " none=" .. d .. " hatchet=" .. e .. " place=" .. f .. " giver=" .. g)`,
});

run('search lists the newest first and the filters (kind, favourites, how far back) narrow it', {
  pre: SAVED('{}'),
  body: `${SEARCH_PAGES}
local all, total = R.Run(es, "")
local notes = ids((R.Run(es, "", { group = "notes" })))
local quests = ids((R.Run(es, "", { group = "quests" })))
local favs = ids((R.Run(es, "", { favs = true })))
local week = ids((R.Run(es, "", { days = 7, now = NOW })))
local month = ids((R.Run(es, "", { days = 30, now = NOW })))
local both = ids((R.Run(es, "plain", { group = "quests", favs = true })))
RES = (ids(all) == "6,5,4,3,2,1" and total == 6 and notes == "4" and quests == "5,3,2,1" and favs == "5,4" and week == "6,5,4"
  and month == "6,5,4,3,2" and both == "5") and "ok"
  or ("all=" .. ids(all) .. " notes=" .. notes .. " quests=" .. quests .. " favs=" .. favs .. " week=" .. week .. " month=" .. month .. " both=" .. both)`,
});

run('search lists at most Search.MAX pages but counts all of them', {
  pre: SAVED('{}'),
  body: `${SEARCH_PAGES}
local many = {}
for i = 1, 350 do many[i] = { t = NOW - (351 - i), kind = "note", arg = "note number " .. i, zone = "x", m = false } end
local list, total = R.Run(many, "note")
RES = (#list == R.MAX and total == 350 and list[1] == many[350] and list[#list] == many[350 - R.MAX + 1]) and "ok"
  or ("listed=" .. #list .. " total=" .. total)`,
});

run('search tells a changed page again after the pages are rewritten (layoutRev)', {
  pre: SAVED('{}'),
  body: `${SEARCH_PAGES}
local n = es[4]
local before = ids((R.Run(es, "ponte")))
n.arg = "Agora uma torre"
local stale = ids((R.Run(es, "torre")))      -- still the old text in the cache: the page is not told again yet
ns.layoutRev = (ns.layoutRev or 0) + 1
local fresh = ids((R.Run(es, "torre")))
local gone = ids((R.Run(es, "ponte")))
RES = (before == "4" and fresh == "4" and gone == "") and "ok" or ("before=" .. before .. " stale=" .. stale .. " fresh=" .. fresh .. " gone=" .. gone)`,
});

run('the search tab: typing lists the pages after a moment, a click opens the page, a hidden page is said', {
  pre: SAVED(`{
  { t = 1792000000, kind = "note", arg = "A nota da ponte", zone = "x", m = false, fav = true },
  { t = 1792000100, kind = "note", arg = "Outra coisa", zone = "x", m = false },
  { t = 1792000200, kind = "note", arg = "A ponte de novo", zone = "x", m = false },
}`),
  body: `local tab = btn("Search")
tab._OnClick(tab)
local p
for i = #frames, 1, -1 do if rawget(frames[i], "searchBox") then p = frames[i]; break end end
local box = p.searchBox
local function shown() local n = 0 for _, r in ipairs(p.rows) do if r._shown then n = n + 1 end end return n end
local idle = shown()
box:SetText("PONTE"); box._OnTextChanged(box, true)
local early = shown()          -- the word is looked for a moment after the last key
runTimers()
local found = shown()
local first = rawget(p.rows[1].text, "_text")
local firstPlain = (first:gsub("|c%x%x%x%x%x%x%x%x", ""):gsub("|r", ""))
local opened
SkaldAPI.OpenEntry = function(e) opened = e; return true end
p.rows[1]._OnClick(p.rows[1])
local said
local realPrint = print
print = function(m) said = m end
SkaldAPI.OpenEntry = function() return false end
p.rows[2]._OnClick(p.rows[2])
print = realPrint
p.favButton._OnClick(p.favButton)
local onlyFav = shown()
RES = (idle == 0 and early == 0 and found == 2 and firstPlain == "A ponte de novo" and first:find("|cff9c1f12ponte|r", 1, true) and opened and opened.arg == "A ponte de novo"
  and said and said:find("does not show", 1, true) and onlyFav == 1) and "ok"
  or ("idle=" .. idle .. " early=" .. early .. " found=" .. found .. " first=" .. tostring(first) .. " opened=" .. tostring(opened and opened.arg) .. " said=" .. tostring(said) .. " onlyFav=" .. onlyFav)`,
});

run('the search tab has its words in every language', {
  pre: SAVED('{}'),
  body: `local miss = {}
for loc, L in pairs(ns.LOCALES) do
  for _, k in ipairs({ "SEARCH_TAB", "SEARCH_HINT", "SEARCH_FOUND", "SEARCH_SHOWN", "SEARCH_NONE", "SEARCH_KIND", "SEARCH_WHEN", "SEARCH_FAVS", "SEARCH_OPEN", "SEARCH_HIDDEN" }) do
    if type(L[k]) ~= "string" then miss[#miss + 1] = loc .. "." .. k end
  end
  if #L.SEARCH_KINDS ~= #ns.Search.GROUPS then miss[#miss + 1] = loc .. ".SEARCH_KINDS" end
  if #L.SEARCH_WHENS ~= #ns.Search.DAYS then miss[#miss + 1] = loc .. ".SEARCH_WHENS" end
end
RES = (#miss == 0) and "ok" or table.concat(miss, ",")`,
});

// The Bard's jukebox ---------------------------------------------------------------------------------------------
run('the Bard: play sends the number of the song, stop stops the music, next and before go round, a closed music option plays nothing', {
  pre: 'GetTime = function() return 100 end\n' + SAVED('{}'),
  body: `local B = ns.Bard
local ids = {}
for i, t in ipairs(B.TRACKS) do ids[#ids + 1] = t.id end
B.Play(2)
local first = MUSIC.played[#MUSIC.played - 1] == B.TRACKS[2].id and MUSIC.played[#MUSIC.played] == B.TRACKS[2].path and B.playing == 2
B.Step(1)
local nextOk = B.playing == 3 and MUSIC.played[#MUSIC.played - 1] == B.TRACKS[3].id
B.Play(#B.TRACKS); B.Step(1)
local wrapNext = B.playing == 1
B.Step(-1)
local wrapPrev = B.playing == #B.TRACKS
B.Stop()
local stopped = B.playing == nil and MUSIC.stopped >= 1
B.last = nil; B.Step(1)
local fromNothing = B.playing == 1
B.Stop()
B.Play(4); B.Stop(); B.Play(B.last)
local again = B.playing == 4 and MUSIC.played[#MUSIC.played - 1] == B.TRACKS[4].id
B.Stop()
local before = #MUSIC.played
MUSIC.cvars.Sound_EnableMusic = "0"
local refused = B.Play(1) == false and #MUSIC.played == before and B.playing == nil
MUSIC.cvars.Sound_EnableMusic = "1"
B.SetVolume(0.25)
local vol = MUSIC.cvars.Sound_MusicVolume == "0.25" and math.abs(B.Volume() - 0.25) < 0.001
B.SetVolume(7)
local clamp = MUSIC.cvars.Sound_MusicVolume == "1.00"
RES = (first and nextOk and wrapNext and wrapPrev and stopped and fromNothing and again and refused and vol and clamp and #ids == #B.TRACKS and #ids >= 30) and "ok"
  or ("first=" .. tostring(first) .. " next=" .. tostring(nextOk) .. " wrapNext=" .. tostring(wrapNext) .. " wrapPrev=" .. tostring(wrapPrev)
    .. " stopped=" .. tostring(stopped) .. " fromNothing=" .. tostring(fromNothing) .. " refused=" .. tostring(refused) .. " vol=" .. tostring(vol) .. " clamp=" .. tostring(clamp))`,
});

run('the Bard tab: a click on a song plays it and shows it, a second click stops it, the buttons work, the clock counts, and the words are in every language', {
  pre: 'GetTime = function() return 100 end\n' + SAVED('{}'),
  body: `local tab = btn("Bard")
tab._OnClick(tab)
local p
for i = #frames, 1, -1 do if rawget(frames[i], "rows") and rawget(frames[i], "mainButton") then p = frames[i]; break end end
local B = ns.Bard
B.Stop()
p.rows[3]._OnClick(p.rows[3])
local playsRow = B.playing == 3 and rawget(p.song, "_text") == ns.LOCALES.enUS.BARD_TRACKS[3] and rawget(p.state, "_text") == ns.LOCALES.enUS.BARD_PLAYING
  and p.rows[3].active and not p.rows[2].active
  and tostring(rawget(p.rows[3].disc, "_tex")):find("bard_note_on", 1, true)
p.nextButton._OnClick(p.nextButton)
local nextOk = B.playing == 4
p.prevButton._OnClick(p.prevButton)
p.prevButton._OnClick(p.prevButton)
local prevOk = B.playing == 2
p.rows[2]._OnClick(p.rows[2])
local stopsRow = B.playing == nil and rawget(p.state, "_text") == ns.LOCALES.enUS.BARD_STOPPED and rawget(p.clock, "_text") == ""
p.mainButton._OnClick(p.mainButton)
local mainPlays = B.playing == 2   -- after a stop the big button plays the piece that was playing, not the first
p.mainButton._OnClick(p.mainButton)
local mainStops = B.playing == nil
p.rows[4]._OnClick(p.rows[4]); p.Animate()
local pictureOn = rawget(p, "rise") == nil and rawget(p.tabNote, "_shown") == true
p.rows[4]._OnClick(p.rows[4]); p.Animate()
local pictureOff = rawget(p.tabNote, "_shown") ~= true
local ticks = 1000
GetTime = function() ticks = ticks + 1; return ticks end   -- each song begins at its own moment
local open = false
SkaldAPI.IsBookOpen = function() return open end
local opened
SkaldAPI.OpenSection = function(id) opened = id end
B.Play(5); p.Animate()
local miniShown = rawget(p.mini, "_shown") == true
open = true; p.Animate()
local miniHidesOpen = rawget(p.mini, "_shown") ~= true
open = false; p.Animate()
p.mini._OnClick(p.mini, "LeftButton")
local miniOpens = opened == "bard"
p.mini._OnClick(p.mini, "RightButton"); p.Animate()
local miniDismissed = rawget(p.mini, "_shown") ~= true
B.Play(5); p.Animate()
local miniBack = rawget(p.mini, "_shown") == true
B.Stop(); p.Animate()
local miniGone = rawget(p.mini, "_shown") ~= true
local miniOk = miniShown and miniHidesOpen and miniOpens and miniDismissed and miniBack and miniGone
local clockOk = B.Clock(65) == "01:05" and B.Clock(0) == "00:00" and B.Clock(-3) == "00:00"
MUSIC.cvars.Sound_EnableMusic = "0"
p.rows[1]._OnClick(p.rows[1])
local offSaid = B.playing == nil and rawget(p.off, "_text") == ns.LOCALES.enUS.BARD_MUSIC_OFF
MUSIC.cvars.Sound_EnableMusic = "1"
local miss = {}
for _, loc in ipairs({ "enUS", "ptBR", "frFR", "esES", "esMX", "deDE" }) do
  local L = ns.LOCALES[loc]
  for _, k in ipairs({ "BARD_TAB", "BARD_LEFT", "BARD_RIGHT", "BARD_PLAYING", "BARD_STOPPED", "BARD_PICK", "BARD_VOLUME", "BARD_VOL_NOTE", "BARD_MUSIC_OFF", "BARD_TIP_PLAY", "BARD_TIP_STOP", "BARD_TIP_PREV", "BARD_TIP_NEXT", "BARD_GAME_VOLUME", "BARD_FOOTNOTE", "BARD_HUD_CLOSED", "BARD_HUD_TIP" }) do
    if type(L[k]) ~= "string" or L[k] == "" then miss[#miss + 1] = loc .. "." .. k end
  end
  if type(L.BARD_TRACKS) ~= "table" or #L.BARD_TRACKS ~= #B.TRACKS then miss[#miss + 1] = loc .. ".BARD_TRACKS" end
end
RES = (playsRow and nextOk and prevOk and stopsRow and mainPlays and mainStops and pictureOn and pictureOff and miniOk and clockOk and offSaid and #miss == 0) and "ok"
  or ("playsRow=" .. tostring(playsRow) .. " next=" .. tostring(nextOk) .. " prev=" .. tostring(prevOk) .. " stopsRow=" .. tostring(stopsRow)
    .. " mainPlays=" .. tostring(mainPlays) .. " mainStops=" .. tostring(mainStops) .. " picOn=" .. tostring(pictureOn) .. " picOff=" .. tostring(pictureOff) .. " mini=" .. tostring(miniShown) .. tostring(miniHidesOpen) .. tostring(miniOpens) .. tostring(miniDismissed) .. tostring(miniBack) .. tostring(miniGone) .. " clock=" .. tostring(clockOk) .. " offSaid=" .. tostring(offSaid) .. " missing: " .. table.concat(miss, ","))`,
});

run('the Bard: the list has pages the corners turn, the song that plays brings its page, and the order left to chance never repeats the song and goes back through what played', {
  pre: 'GetTime = function() return 100 end\n' + SAVED('{}'),
  body: `local B = ns.Bard
local tab = btn("Bard"); tab._OnClick(tab)
local p
for i = #frames, 1, -1 do if rawget(frames[i], "orderItems") then p = frames[i]; break end end
B.Stop(); B.last = nil; B.history = {}; B.page = 1
local pages = B.Pages() == math.ceil(#B.TRACKS / 6) and B.Pages() >= 5
local rows1 = p.rows[1]._shown == true and rawget(p.rows[1], "song") == 1 and rawget(p.rows[6], "song") == 6
p.pager.Turn(1)
p.pager.Turn(0)
local turned = B.page == 2
p.mainButton._OnClick(p.mainButton)   -- nothing played yet, not by chance: the first song, and the list shows its page
local firstBack = B.playing == 1 and B.page == 1
B.Play(#B.TRACKS)
local follows = B.page == B.Pages()
p.Refresh()
local lastRows = 0
for _, r in ipairs(p.rows) do if rawget(r, "song") then lastRows = lastRows + 1 end end
local partial = lastRows == #B.TRACKS - (B.Pages() - 1) * 6
local atEnd = not p.pager.CanNext() and p.pager.CanPrev()
SkaldDB.bardShuffle = true
B.Stop(); B.last = nil; B.history = {}
B.Play(5)
local never, distinct = true, {}
for k = 1, 60 do
  local before = B.playing
  B.Step(1)
  if B.playing == before then never = false end
  distinct[B.playing] = true
end
local spread = 0
for _ in pairs(distinct) do spread = spread + 1 end
B.Play(7); B.Play(9); B.Step(1)
local landed = B.playing
B.Step(-1)
local wentBack = B.playing == 9
B.Step(-1)
local wentBack2 = B.playing == 7
SkaldDB.bardShuffle = false
B.Play(1); B.Step(1)
local ordered = B.playing == 2
RES = (pages and rows1 and turned and firstBack and follows and partial and atEnd and never and spread >= 10 and wentBack and wentBack2 and ordered) and "ok"
  or ("pages=" .. tostring(pages) .. " rows1=" .. tostring(rows1) .. " turned=" .. tostring(turned) .. " firstBack=" .. tostring(firstBack) .. " follows=" .. tostring(follows)
    .. " partial=" .. tostring(partial) .. "(" .. lastRows .. "/" .. B.Pages() .. "/" .. #B.TRACKS .. ")" .. " atEnd=" .. tostring(atEnd) .. " never=" .. tostring(never) .. " spread=" .. spread .. " back=" .. tostring(wentBack) .. tostring(wentBack2) .. " ordered=" .. tostring(ordered))`,
});

run('the Bard goes on by itself: when a song has run its length the next begins (by chance with Shuffle), nothing changes before, a stopped Bard stays stopped, and every song has a length', {
  pre: SAVED('{}'),
  body: `local B = ns.Bard
local now = 5000
GetTime = function() return now end
local allLen = true
for _, t in ipairs(B.TRACKS) do if type(t.len) ~= "number" or t.len < 10 or t.len > 400 then allLen = false end end
SkaldDB.bardShuffle = false
B.Stop(); B.last = nil; B.history = {}
B.Play(3)
local len = B.TRACKS[3].len
now = now + len - 5
local early = B.Tick() == false and B.playing == 3
now = now + 5
local advanced = B.Tick() == true and B.playing == 4 and B.since == now
now = now + 1
local notYet = B.Tick() == false and B.playing == 4
B.Play(#B.TRACKS); now = now + B.TRACKS[#B.TRACKS].len
local wraps = B.Tick() == true and B.playing == 1
SkaldDB.bardShuffle = true
B.Play(2); now = now + B.TRACKS[2].len
local chance = B.Tick() == true and B.playing ~= 2 and B.playing ~= nil
SkaldDB.bardShuffle = false
B.Stop(); now = now + 1000
local stays = B.Tick() == false and B.playing == nil
B.Play(1); now = now + B.TRACKS[1].len
MUSIC.cvars.Sound_EnableMusic = "0"
local quits = B.Tick() == true and B.playing == nil
MUSIC.cvars.Sound_EnableMusic = "1"
RES = (allLen and early and advanced and notYet and wraps and chance and stays and quits) and "ok"
  or ("allLen=" .. tostring(allLen) .. " early=" .. tostring(early) .. " advanced=" .. tostring(advanced) .. " notYet=" .. tostring(notYet) .. " wraps=" .. tostring(wraps)
    .. " chance=" .. tostring(chance) .. " stays=" .. tostring(stays) .. " quits=" .. tostring(quits))`,
});

run('the Bard notice: in every look the three buttons end inside the picture, the name has room, and the name does not run under them', {
  pre: 'GetTime = function() return 100 end\n' + SAVED('{}'),
  body: `local B = ns.Bard
local tab = btn("Bard"); tab._OnClick(tab)
local bad = {}
for _, key in ipairs({ "bar", "scroll", "wood", "medal" }) do
  local l = B.HudLayout(key)
  if not (l.stopX + 13 < l.w - 8) then bad[#bad + 1] = key .. " stop outside" end
  if not (l.prevX < l.nextX and l.nextX < l.stopX) then bad[#bad + 1] = key .. " buttons out of order" end
  if not (l.textRight - l.textLeft >= 100) then bad[#bad + 1] = key .. " name room " .. (l.textRight - l.textLeft) end
  if not (l.textRight <= l.prevX - 13) then bad[#bad + 1] = key .. " name under the buttons" end
end
RES = (#bad == 0) and "ok" or table.concat(bad, "; ")`,
});

run('the Bard notice: four looks stepped through on the Bard tab, a look just chosen shows at once with the book open, the button Stop of a picture stops, and the names are in every language', {
  pre: 'GetTime = function() return 100 end\n' + SAVED('{}'),
  body: `local B = ns.Bard
local tab = btn("Bard"); tab._OnClick(tab)
local p
for i = #frames, 1, -1 do if rawget(frames[i], "hudName") then p = frames[i]; break end end
SkaldDB.bardHud = nil
SkaldAPI.IsBookOpen = function() return true end
B.Stop(); B.last = nil
p.Refresh()
local default = B.HudStyle() == "bar"
local function art() return tostring(rawget(p.mini.tex or p.mini, "_tex")) end
p.hudNext._OnClick(p.hudNext)
local scroll = SkaldDB.bardHud == "scroll" and p.mini._shown == true   -- shown with the book open, for a moment, though nothing plays
local stopArt = tostring(rawget(p.miniStopArt.tex, "_tex")):find("hud_scroll_stop", 1, true) ~= nil
p.hudNext._OnClick(p.hudNext); p.hudNext._OnClick(p.hudNext)
local medal = SkaldDB.bardHud == "medal" and tostring(rawget(p.miniStopArt.tex, "_tex")):find("hud_medal_stop", 1, true) ~= nil
p.hudNext._OnClick(p.hudNext)
local round = SkaldDB.bardHud == "bar"   -- four looks go round
p.hudBack._OnClick(p.hudBack)
local back = SkaldDB.bardHud == "medal"
local named = rawget(p.hudName.text, "_text") == ns.LOCALES.enUS.BARD_HUDS[4]
SkaldDB.bardHud = "plate"   -- a look that is gone (kept by an earlier version) falls back to the first one
local gone = B.HudStyle() == "bar"
SkaldDB.bardHud = "wood"; p.ApplyHud()
B.Play(1)
SkaldAPI.IsBookOpen = function() return false end
p.Animate()
local shown = p.mini._shown == true
SkaldDB.bardShuffle = false
B.Play(5)
p.miniNext._OnClick(p.miniNext)
local skipNext = B.playing == 6
p.miniPrev._OnClick(p.miniPrev); p.miniPrev._OnClick(p.miniPrev)
local skipPrev = B.playing == 4
p.miniStopArt._OnClick(p.miniStopArt)
local stopped = B.playing == nil and skipNext and skipPrev
local miss = {}
for _, loc in ipairs({ "enUS", "ptBR", "frFR", "esES", "esMX", "deDE" }) do
  local L = ns.LOCALES[loc]
  if type(L.BARD_HUD_LABEL) ~= "string" or not L.BARD_HUD_LABEL:find("%s", 1, true) or type(L.BARD_HUDS) ~= "table" or #L.BARD_HUDS ~= 4 then miss[#miss + 1] = loc end
end
RES = (default and scroll and stopArt and medal and round and back and named and gone and shown and stopped and #miss == 0) and "ok"
  or ("default=" .. tostring(default) .. " scroll=" .. tostring(scroll) .. " stopArt=" .. tostring(stopArt) .. " medal=" .. tostring(medal) .. " gone=" .. tostring(gone)
    .. " round=" .. tostring(round) .. " back=" .. tostring(back) .. " named=" .. tostring(named) .. " shown=" .. tostring(shown) .. " stopped=" .. tostring(stopped) .. " missing: " .. table.concat(miss, ","))`,
});

// every picture of the notice is in the folder
{
  const names = [];
  for (const k of ['bar', 'scroll', 'wood', 'medal']) names.push('hud_' + k, 'hud_' + k + '_icon', 'hud_' + k + '_stop');
  const lost = names.filter(n => !fs.existsSync(path.join(ADDONS, 'Skald', 'Textures', 'skald2', n + '.tga')));
  if (!lost.length) console.log('  ok    every picture of the looks of the Bard notice is in the folder (' + names.length + ')');
  else { failed++; console.log('  FAIL  pictures of the looks of the Bard notice missing: ' + lost.join(', ')); }
}

run('the column of tabs: eleven for a hunter, always; Settings is one tab whose three pages (Style, Notices, Options) are turned by the corners of the book; the cover has its tab; the open tab has its own picture; the column stays above the foot of the cover', {
  pre: SAVED('{}'),
  body: `local function column()
  local n, lowest, names = 0, 0, {}
  for _, f in ipairs(frames) do
    local top = rawget(f, "top")
    if type(top) == "number" and rawget(f, "tex") and rawget(f, "text") and f._shown == true then
      n = n + 1; lowest = math.max(lowest, -top + 34); names[#names + 1] = tostring(rawget(f.text, "_text"))
    end
  end
  return n, lowest, table.concat(names, ",")
end
local function lit(label) local b = btn(label); return b and b.active == true end
local n0, low0, names0 = column()
local coverLit = lit("Cover")
local artOn = tostring(rawget(btn("Cover").tex, "_tex")):find("tab_active", 1, true) and tostring(rawget(btn("Journeys").tex, "_tex")):find("tab_idle", 1, true)
local settings = btn("Settings"); settings._OnClick(settings)
local n1, low1, names1 = column()
local settingsLit = lit("Settings")
local panel
for i = #frames, 1, -1 do if rawget(frames[i], "subs") then panel = frames[i]; break end end
local page1 = panel.pager.Current() == 1 and panel.subs[1]._shown == true and panel.subs[2]._shown ~= true
local folio1 = panel.pager.Folio()
panel.pager.Turn(1)
local page2 = panel.pager.Current() == 2 and panel.subs[2]._shown == true and panel.subs[1]._shown ~= true and panel.pager.Folio() == folio1 + 2
panel.pager.Turn(1); panel.pager.Turn(1)
local page3 = panel.pager.Current() == 3 and not panel.pager.CanNext() and panel.pager.CanPrev()
panel.GoTo("style")
local goTo = panel.pager.Current() == 1 and not panel.pager.CanPrev()
local days = btn("Journeys"); days._OnClick(days)
local n2, _, names2 = column()
settings._OnClick(settings)
local back = lit("Settings")
RES = (n0 == 11 and names0:find("Cover", 1, true) and coverLit and artOn and n1 == 11 and n2 == 11 and settingsLit and back
  and not names1:find("Style", 1, true) and not names1:find("Options", 1, true)
  and page1 and page2 and page3 and goTo and low0 <= 580 - 56 and low1 <= 580 - 56) and "ok"
  or ("closed=" .. n0 .. " (" .. names0 .. ") coverLit=" .. tostring(coverLit) .. " art=" .. tostring(artOn) .. " open=" .. n1 .. " (" .. names1 .. ") settingsLit=" .. tostring(settingsLit)
    .. " pages=" .. tostring(page1) .. tostring(page2) .. tostring(page3) .. tostring(goTo) .. " after=" .. n2 .. " back=" .. tostring(back) .. " lowest=" .. low0 .. "/" .. low1)`,
});

run('every page the search can list opens in the real book, the summary of a closed day included', {
  pre: `local yesterday = NOW - 86400
${SAVED(`{
  { t = yesterday, kind = "quest", arg = "Plain Task", zone = "Elwynn Forest", m = false, idx = 1, tier = 1, fav = true },
  { t = yesterday + 60, kind = "note", arg = "A lembrança da ponte", zone = "Elwynn Forest", m = false },
  { t = yesterday + 120, kind = "zone", arg = "Elwynn Forest", zone = "Elwynn Forest", m = false, idx = 1 },
  { t = yesterday + 3600, kind = "day", arg = date("%Y-%m-%d", yesterday), zone = "Elwynn Forest", m = false, idx = 1,
    day = { q = 2, l = 0, d = 0, z = 1, u = 0, b = 0, a = 0, k = 5, s = 1300 } },
}`)}`,
  body: `local R = ns.Search
local list = R.Run(SkaldCharDB.entries, "")
local kinds, bad = {}, {}
for _, e in ipairs(list) do
  kinds[e.kind] = true
  if SkaldAPI.OpenEntry(e) ~= true then bad[#bad + 1] = tostring(e.kind) end
end
RES = (kinds.quest and kinds.note and kinds.zone and kinds.day and #bad == 0) and "ok"
  or ("kinds: quest=" .. tostring(kinds.quest) .. " note=" .. tostring(kinds.note) .. " zone=" .. tostring(kinds.zone) .. " day=" .. tostring(kinds.day) .. " did not open: " .. table.concat(bad, ","))`,
});

run('search paints the words found, cuts a long text where the first one shows, and keeps a bar of the text from being read as a code', {
  pre: SAVED('{}'),
  body: `local R = ns.Search
local C = "ff9c1f12"
local function H(text, q, limit) return R.Highlight(text, R.Terms(q), C, limit) end
local a = H("Miss\\195\\163o dos Fantasmas", "MISSAO fant")
local b = H("o mar, o mar e o mar", "mar")
local c = H("ponte pontes", "pont ponte")
local long = string.rep("palavra ", 30) .. "tesouro " .. string.rep("fim ", 30)
local d = H(long, "tesouro", 100)
local e = H("a|nb ponte", "ponte")
local f = H("nada a destacar aqui", "")
local ok1 = a == "|c" .. C .. "Miss\\195\\163o|r dos |c" .. C .. "Fant|rasmas"
local ok2 = b == "o |c" .. C .. "mar|r, o |c" .. C .. "mar|r e o |c" .. C .. "mar|r"
local ok3 = c == "|c" .. C .. "ponte|r |c" .. C .. "ponte|rs"
local ok4 = d:sub(1, 3) == "..." and d:find("|c" .. C .. "tesouro|r", 1, true) and d:sub(-3) == "..." and #d < 160
local ok5 = e == "a||nb |c" .. C .. "ponte|r"
local ok6 = f == "nada a destacar aqui"
RES = (ok1 and ok2 and ok3 and ok4 and ok5 and ok6) and "ok" or ("accents=" .. tostring(ok1) .. " repeat=" .. tostring(ok2) .. " joined=" .. tostring(ok3) .. " cut=" .. tostring(ok4) .. " bar=" .. tostring(ok5) .. " plain=" .. tostring(ok6) .. " d=" .. d)`,
});

run('the search tab: the kind and the time are chosen from a list, one list open at a time, and a choice away from the usual shows as chosen', {
  pre: SAVED(`{
  { t = NOW - 86400, kind = "note", arg = "uma nota rara", zone = "x", m = false },
  { t = NOW - 86400 * 40, kind = "quest", arg = "velha tarefa rara", zone = "x", m = false, idx = 1, tier = 1 },
  { t = NOW - 3600, kind = "quest", arg = "tarefa rara de hoje", zone = "x", m = false, idx = 1, tier = 1 },
}`),
  body: `local tab = btn("Search")
tab._OnClick(tab)
local p
for i = #frames, 1, -1 do if rawget(frames[i], "searchBox") then p = frames[i]; break end end
local function shown() local n = 0 for _, r in ipairs(p.rows) do if r._shown == true then n = n + 1 end end return n end
p.searchBox:SetText("rara"); p.searchBox._OnTextChanged(p.searchBox, true); runTimers()
local base = shown()                                  -- the three pages
local closed = p.kindList._shown ~= true and p.whenList._shown ~= true
p.kindButton._OnClick(p.kindButton)
local kindOpen = p.kindList._shown == true
p.whenButton._OnClick(p.whenButton)
local oneAtATime = p.whenList._shown == true and p.kindList._shown ~= true
p.whenItems[3]._OnClick(p.whenItems[3])             -- the last 30 days
local pickedClosed = p.whenList._shown ~= true
local month = shown()
local whenText = rawget(p.whenButton.text, "_text")
local whenChosen = p.whenButton.active
p.kindButton._OnClick(p.kindButton)
p.kindItems[2]._OnClick(p.kindItems[2])             -- quests
local quests = shown()
local kindText = rawget(p.kindButton.text, "_text")
p.kindItems[8]._OnClick(p.kindItems[8])             -- notes
local notes = shown()
p.kindItems[1]._OnClick(p.kindItems[1])             -- everything again
p.whenItems[1]._OnClick(p.whenItems[1])             -- any time
local all = shown()
RES = (base == 3 and closed and kindOpen and oneAtATime and pickedClosed and month == 2 and quests == 1 and notes == 1 and all == 3
  and whenText:find("30", 1, true) and kindText:find("Quests", 1, true) and whenChosen == true and p.kindButton.active == false) and "ok"
  or ("base=" .. base .. " closed=" .. tostring(closed) .. " open=" .. tostring(kindOpen) .. " one=" .. tostring(oneAtATime) .. " picked=" .. tostring(pickedClosed)
    .. " month=" .. month .. " quests=" .. quests .. " notes=" .. notes .. " all=" .. all .. " when=" .. tostring(whenText) .. " kind=" .. tostring(kindText) .. " chosen=" .. tostring(whenChosen))`,
});

run('the search tab shows the picture of each page, the star of a favourite and a faint word in the empty box', {
  pre: SAVED(`{
  { t = NOW - 7200, kind = "note", arg = "a nota rara", zone = "x", m = false, fav = true },
  { t = NOW - 3600, kind = "quest", arg = "a tarefa rara", zone = "x", m = false, idx = 1, tier = 3 },
}`),
  body: `local tab = btn("Search")
tab._OnClick(tab)
local p
for i = #frames, 1, -1 do if rawget(frames[i], "searchBox") then p = frames[i]; break end end
p.searchBox:SetText(""); p.searchBox._OnTextChanged(p.searchBox, true)
local before = p.placeholder._shown
p.searchBox:SetText("rara"); p.searchBox._OnTextChanged(p.searchBox, true); runTimers()
local typed = p.placeholder._shown
local quest, note = p.rows[1], p.rows[2]
RES = (before == true and typed == false and rawget(quest.icon, "_tex") and rawget(quest.icon, "_tex"):find("seal3", 1, true)
  and rawget(note.icon, "_tex") and rawget(note.icon, "_tex"):find("dd_scroll", 1, true) and note.star._shown == true and quest.star._shown == false
  and rawget(p.rightTitle, "_text") == "Results") and "ok"
  or ("placeholder " .. tostring(before) .. "/" .. tostring(typed) .. " quest=" .. tostring(rawget(quest.icon, "_tex")) .. " note=" .. tostring(rawget(note.icon, "_tex"))
    .. " stars " .. tostring(note.star._shown) .. "/" .. tostring(quest.star._shown) .. " title=" .. tostring(rawget(p.rightTitle, "_text")))`,
});

run('the look of the tabs: the Style tab steps through five looks, each tab takes the picture and the ink of the look, the ribbon has a colour for each shut tab, and the choice is kept', {
  pre: SAVED('{}'),
  body: `local p
local st = btn("Settings"); st._OnClick(st)
for i = #frames, 1, -1 do if rawget(frames[i], "lookName") then p = frames[i]; break end end
local days, cover = btn("Journeys"), btn("Cover")
local function pic(b) return tostring(rawget(b.tex, "_tex")) end
local first = pic(days):find("tab_idle", 1, true) ~= nil and SkaldDB.tabStyle == nil
p.lookNext._OnClick(p.lookNext)
local ribbon = SkaldDB.tabStyle == "ribbon" and pic(days):find("tab_ribbon_red_idle", 1, true) ~= nil and rawget(p.lookName.text, "_text") == ns.LOCALES.enUS.TAB_LOOKS[2] and pic(cover):find("tab_ribbon_red_idle", 1, true) ~= nil and pic(btn("Settings")):find("tab_ribbon_active", 1, true) ~= nil   -- Settings is the open one
p.lookNext._OnClick(p.lookNext); p.lookNext._OnClick(p.lookNext)
local parchment = SkaldDB.tabStyle == "parchment" and pic(days):find("tab_parchment_idle", 1, true) ~= nil
p.lookNext._OnClick(p.lookNext); p.lookNext._OnClick(p.lookNext)
local round = SkaldDB.tabStyle == "leather" and pic(days):find("tab_idle", 1, true) ~= nil   -- five steps go round
p.lookBack._OnClick(p.lookBack)
local back = SkaldDB.tabStyle == "wood" and pic(days):find("tab_wood_idle", 1, true) ~= nil
local miss = {}
for _, loc in ipairs({ "enUS", "ptBR", "frFR", "esES", "esMX", "deDE" }) do
  local L = ns.LOCALES[loc]
  if type(L.OPT_TABLOOK) ~= "string" or type(L.TAB_LOOKS) ~= "table" or #L.TAB_LOOKS ~= 5 then miss[#miss + 1] = loc end
end
RES = (first and ribbon and parchment and round and back and #miss == 0) and "ok"
  or ("first=" .. tostring(first) .. " ribbon=" .. tostring(ribbon) .. " parchment=" .. tostring(parchment) .. " round=" .. tostring(round) .. " back=" .. tostring(back) .. " missing: " .. table.concat(miss, ","))`,
});

run('dark mode: the Style switch updates existing pages, headings, surfaces and new tabs immediately, and restores the original appearance', {
  pre: `__locale = "ptBR"
SkaldDB = { paperStyle = "war", ink = 2, cover = "blue" }`,
  body: `local switch
for _, f in ipairs(frames) do if rawget(f, "darkMode") then switch = f.darkMode; break end end
assert(switch and switch.caption == "Modo escuro", "Style switch missing")
assert(not ns.IsDarkMode(), "dark mode enabled on an existing install")
local labels, saved = {}, {}
for _, fs in ipairs(FONTS) do
  if fs:GetText() == ns.LOCALES.ptBR.BARD_RIGHT or fs:GetText() == ns.LOCALES.ptBR.BARD_GAME_VOLUME then
    labels[#labels + 1] = fs
    saved[fs] = { fs:GetTextColor() }
  end
end
assert(#labels >= 2, "Bard text missing")
local entries, n, revision = SkaldCharDB.entries, #SkaldCharDB.entries, ns.layoutRev or 0
switch._OnClick(switch)
assert(SkaldDB.darkMode == true and ns.IsDarkMode(), "switch did not save preference")
assert((ns.layoutRev or 0) > revision, "page/search colours stayed cached")
for _, fs in ipairs(labels) do
  local r,g,b = fs:GetTextColor()
  assert(r > .7 and g > .6 and b > .3, "old text remained dark")
end
local papers = 0
for _, t in ipairs(TEXTURES) do
  local file = rawget(t, "_tex")
  if type(file) == "string" and (file:find("parchment_war",1,true) or file:find("burn9",1,true) or file:find("ui_corner_",1,true)) then
    papers = papers + 1
    local c = rawget(t,"_vertexColor")
    local corner = file:find("ui_corner_",1,true)
    assert(c and c[1] < (corner and .3 or .2) and c[2] < (corner and .3 or .2) and c[3] < (corner and .3 or .21), "a page edge stayed light")
  end
end
assert(papers >= 14, "paper, edges or turn corners missing")
local late = CreateFrame("Frame"):CreateFontString()
ns.ThemeText(late, SkaldAPI.C_BODY[1], SkaldAPI.C_BODY[2], SkaldAPI.C_BODY[3])
local r,g,b = late:GetTextColor()
assert(r > .8 and g > .8, "a late-created tab used light-mode ink")
switch._OnClick(switch)
assert(not SkaldDB.darkMode and not ns.IsDarkMode(), "switch did not return to light")
for _, fs in ipairs(labels) do
  local r,g,b = fs:GetTextColor(); local c = saved[fs]
  assert(r == c[1] and g == c[2] and b == c[3], "original lettering not restored")
end
assert(SkaldDB.paperStyle == "war" and SkaldDB.ink == 2 and SkaldDB.cover == "blue", "visual choices were overwritten")
assert(SkaldCharDB.entries == entries and #entries == n, "switch changed the diary")
RES = "ok"`,
});

for (const savedDark of [false, true]) run('dark mode: the cover ribbon darkens with ivory totals and restores its light artwork, saved mode ' + savedDark, {
  pre: `SkaldDB = { darkMode = ${savedDark} }`,
  body: `local counts, original = {}, {}
for _, fs in ipairs(FONTS) do
  local point = rawget(fs,"_pt")
  local seal = point and type(point[2]) == "table" and rawget(point[2],"_tex")
  if type(seal) == "string" and seal:match("seal%d$") then
    counts[#counts + 1] = fs
    original[fs] = { text = fs:GetText() }
  end
end
assert(#counts == 6, "six ribbon counters not found")
local ribbon
for _, t in ipairs(TEXTURES) do
  local file = rawget(t,"_tex")
  if type(file) == "string" and file:match("ui_ribbon$") then ribbon = t; break end
end
assert(ribbon, "cover ribbon missing")
ns.SetDarkMode(false)
for _, fs in ipairs(counts) do original[fs].color = { fs:GetTextColor() } end
local function luminance(r,g,b)
  local function channel(c) return c <= .04045 and c/12.92 or ((c+.055)/1.055)^2.4 end
  return .2126*channel(r)+.7152*channel(g)+.0722*channel(b)
end
ns.SetDarkMode(true)
local tint = rawget(ribbon,"_vertexColor") or { 1, 1, 1 }
assert(tint[1] < .4 and tint[2] < .4 and tint[3] < .4, "cover ribbon remained bright gold")
for _, fs in ipairs(counts) do
  local r,g,b = fs:GetTextColor()
  assert(r > .8 and g > .8 and b > .7, "dark ribbon counter did not use ivory ink")
  -- An opaque white source pixel is the brightest possible part of the tinted artwork.
  local background = luminance(tint[1],tint[2],tint[3])
  assert((luminance(r,g,b)+.05)/(background+.05) >= 4.5, "counter lost contrast on dark ribbon")
  assert(fs:GetText() == original[fs].text, "theme changed a rarity total")
end
ns.SetDarkMode(false)
local light = ribbon._vertexColor
assert(light[1] == 1 and light[2] == 1 and light[3] == 1, "golden light ribbon not restored")
for _, fs in ipairs(counts) do
  local r,g,b = fs:GetTextColor(); local c = original[fs].color
  assert(r == c[1] and g == c[2] and b == c[3], "light ribbon ink not restored")
end
RES = "ok"`,
});

run('dark mode: rarity selectors use a charcoal centre and gold outline without changing filters or seals', {
  body: `local selectors, original = {}, {}
local atlasTarget
for _, f in ipairs(frames) do
  local inner, icon = rawget(f,"inner"), rawget(f,"icon")
  local ring = rawget(f,"ring") or rawget(f,"mark")
  local file = icon and rawget(icon,"_tex")
  if inner and ring and type(file) == "string" and file:match("seal%d$") then
    selectors[#selectors + 1] = { button = f, inner = inner, ring = ring, icon = icon }
    original[f] = { inner = inner._fillColor, ring = ring._fillColor, file = file, alpha = rawget(icon,"_alpha") or 1 }
    if rawget(f,"mark") and file:match("seal3$") then atlasTarget = f end
  end
end
assert(#selectors == 18 and atlasTarget, "Atlas and Options rarity selectors missing")
local mapTier = SkaldAtlasDB.minTier
ns.SetDarkMode(true)
assert(SkaldAtlasDB.minTier == mapTier, "theme changed minimum map rarity")
for _, s in ipairs(selectors) do
  local c = s.inner._fillColor
  assert(c[1] < .2 and c[2] < .2 and c[3] < .2, "cream selection centre remained")
  local outline = s.ring._fillColor
  assert(outline[1] > .7 and outline[2] > .6 and outline[3] < .5, "selection outline not gold")
  assert(s.icon._tex == original[s.button].file and (rawget(s.icon,"_alpha") or 1) == original[s.button].alpha, "theme altered seal or rarity fading")
end
atlasTarget._OnClick(atlasTarget)
assert(SkaldAtlasDB.minTier == 3 and atlasTarget.mark:IsShown() and atlasTarget.inner:IsShown(), "selection no longer applies the filter")
ns.SetDarkMode(false)
for _, s in ipairs(selectors) do
  for i = 1, 4 do
    assert(s.inner._fillColor[i] == original[s.button].inner[i], "light selection centre not restored")
    assert(s.ring._fillColor[i] == original[s.button].ring[i], "light selection outline not restored")
  end
end
assert(SkaldAtlasDB.minTier == 3, "return to light reset chosen filter")
RES = "ok"`,
});

run('dark mode: map fades blend into charcoal, controls retain their states and light colours return', {
  body: `local card = ns.ZoneCard.Build(UIParent, 342)
local alpha = card.fade[1][1]._fillColor[4]
local idle = SkaldAPI.MakeButton(UIParent, 100, 26, "Test")
local active = SkaldAPI.MakeButton(UIParent, 100, 26, "Chosen", "seg")
active:SetActive(true)
local action = SkaldAPI.MakeButton(UIParent, 100, 26, "Action", "gold")
local original = { action.text:GetTextColor() }
ns.SetDarkMode(true)
for _, side in ipairs(card.fade) do
  for _, strip in ipairs(side) do
    local c = strip._fillColor
    assert(c[1] < .2 and c[2] < .2 and c[3] < .2, "cream halo survived around map")
  end
end
assert(card.fade[1][1]._fillColor[4] == alpha, "fade gradient changed")
assert(active.active and active._backdropColor[1] > .2, "chosen control lost its state")
local r,g,b = action.text:GetTextColor()
assert(r > .9 and g > .8 and action._backdropColor[1] < .5, "action label has dark ink on dark fill")
idle._OnEnter(idle)
assert(idle:GetAlpha() == 1, "hover dimmed label")
ns.SetDarkMode(false)
assert(idle:GetAlpha() == .88, "hover did not return to light appearance")
assert(card.fade[1][1]._fillColor[1] == .97 and card.fade[1][1]._fillColor[2] == .89, "original map fade not restored")
assert(action._backdropColor[1] == .89, "action fill not restored")
r,g,b = action.text:GetTextColor()
assert(r == original[1] and g == original[2] and b == original[3], "action ink not restored")
assert(active.active and active._backdropColor[1] == SkaldAPI.C_HEAD[1], "selected light control not restored")
RES = "ok"`,
});

run('dark mode: Search focus, Bard selection and transport hover stay legible across theme changes', {
  pre: 'GetTime = function() return 100 end',
  body: `local search = btn("Search"); search._OnClick(search)
local p
for _, f in ipairs(frames) do if rawget(f,"searchBox") then p = f end end
local box = p.searchBox
box:SetText("")
local placeholder = p.placeholder
assert(placeholder and placeholder:GetAlpha() == .7, "search placeholder missing")
local bard = btn("Bard"); bard._OnClick(bard)
local b
for _, f in ipairs(frames) do if rawget(f,"mainButton") then b = f end end
b.rows[1]._OnClick(b.rows[1])
local playing = ns.Bard.playing
ns.SetDarkMode(true)
assert(placeholder:GetAlpha() == 1 and box._backdropColor[1] < .2, "search retained faded light style")
box._OnEditFocusGained(box)
assert(box._backdropBorderColor[1] > .7 and not placeholder:IsShown(), "search focus not marked")
box._OnEditFocusLost(box)
assert(box._backdropBorderColor[1] < .5 and placeholder:IsShown(), "search focus stuck")
assert(b.rows[1].shade._fillColor[4] > b.rows[1].hover._fillColor[4], "selection weaker than hover")
assert(b.rows[1].line._fillColor[4] > b.rows[2].line._fillColor[4], "playing underline lost")
local normal = b.mainButton.tex._vertexColor[1]
assert(normal < 1 and b.volumeBar.frame._vertexColor[1] < 1, "brass stayed overbright")
b.mainButton._OnEnter(b.mainButton)
assert(b.mainButton.tex._vertexColor[1] > normal, "transport hover invisible")
b.mainButton._OnLeave(b.mainButton)
assert(b.mainButton.tex._vertexColor[1] == normal, "transport hover reset to white")
assert(ns.Bard.playing == playing, "theme interrupted song")
ns.SetDarkMode(false)
assert(placeholder:GetAlpha() == .7 and box._backdropColor[1] == .62, "search light style not restored")
assert(b.mainButton.tex._vertexColor[1] == 1 and b.rows[1].shade._fillColor[4] == .08, "Bard light style not restored")
RES = "ok"`,
});

run('dark mode: rarity labels keep their accents while journal paragraphs use the chosen reading ink', {
  pre: SAVED(`{
    { t = 1792000000, kind = "quest", arg = "Refinement quest", tier = 2, idx = 1, zone = "Darkshore", m = 1439 },
    { t = 1792000100, kind = "death", idx = 1, zone = "Darkshore", m = 1439 },
  }`),
  body: `local e = SkaldCharDB.entries[1]
local entries, tier, idx = SkaldCharDB.entries, e.tier, e.idx
local function questText()
  assert(SkaldAPI.OpenEntry(e), "quest could not be opened")
  for _, fs in ipairs(FONTS) do
    local s = fs:GetText()
    if type(s) == "string" and s:find("Refinement quest",1,true) then return s end
  end
  error("quest paragraph missing")
end
ns.SetDarkMode(true)
local s = questText()
local accent = false
for _, fs in ipairs(FONTS) do
  local caption = fs:GetText()
  if type(caption) == "string" and caption:find("|cff83c56e",1,true) then accent = true end
end
assert(accent and not s:find("|cff83c56e",1,true) and s:find("|cffe1d5bb",1,true), "rarity caption and reading ink not separated")
ns.SetDarkMode(false)
s = questText()
assert(not s:find("|cffe1d5bb",1,true), "dark inline ink survived cached layout")
assert(SkaldCharDB.entries == entries and e.tier == tier and e.idx == idx, "appearance changed stored pages")
RES = "ok"`,
});

run('dark mode: Cartographer preserves discovery and seals while lifting unread maps', {
  pre: `C_Map.GetMapInfo = function(id) return { mapType = 3, name = "Land " .. id, parentMapID = 0 } end\n` + SAVED('{}', 'visitedMaps = { ["map:1439"] = true },'),
  body: `ns.SetDarkMode(true)
local list = ns.Cartographer.List()
SkaldCharDB.visitedMaps = { ["map:" .. list[1].id] = true }
local tab = btn("Charts"); tab._OnClick(tab)
local visited, unknown
for _, f in ipairs(frames) do
  if rawget(f,"map") and rawget(f,"walked") ~= nil and f:IsShown() then
    if f.walked then visited = f else unknown = f end
  end
end
assert(visited and unknown, "map fixtures missing")
assert(not visited.map._desaturated and visited.stamp:IsShown(), "visited map lost colour or seal")
assert(unknown.map._desaturated and not unknown.stamp:IsShown(), "unknown map looked visited")
assert(unknown.map:GetAlpha() == .50 and visited.map:GetAlpha() == .95, "dark map visibility incorrect")
ns.SetDarkMode(false)
assert(unknown.map:GetAlpha() == .38 and visited.map:GetAlpha() == .95, "light map visibility not restored")
assert(unknown.map._desaturated and not unknown.stamp:IsShown() and visited.stamp:IsShown(), "theme changed exploration state")
RES = "ok"`,
});

for (const locale of ['enUS', 'ptBR', 'frFR', 'esES', 'esMX', 'deDE']) run('dark mode: saved night appearance loads in ' + locale, {
  pre: `__locale = "${locale}"; SkaldDB = { darkMode = true }`,
  body: `assert(ns.IsDarkMode(), "saved mode ignored")
local switch
for _, f in ipairs(frames) do if rawget(f, "darkMode") then switch = f.darkMode end end
assert(switch and switch.caption == ns.LOCALES["${locale}"].OPT_DARKMODE, "localized switch missing")
local seen = 0
for _, t in ipairs(TEXTURES) do
  if type(rawget(t,"_tex")) == "string" and t._tex:find("parchment",1,true) then
    local c = rawget(t,"_vertexColor")
    assert(c and c[1] < .2, "saved mode did not tint the initial page")
    seen = seen + 1
  end
end
assert(seen >= 2, "book not built")
local contrast = function(r,g,b)
  local function channel(c) return c <= .04045 and c/12.92 or ((c+.055)/1.055)^2.4 end
  return .2126*channel(r)+.7152*channel(g)+.0722*channel(b)
end
local bg = contrast(.145,.141,.129)
for _, c in ipairs({ SkaldAPI.C_BODY, SkaldAPI.C_HEAD, SkaldAPI.C_MUTED, {0,.22,.65}, {.42,.08,.58}, {.5,.08,.08} }) do
  local r,g,b = ns.ThemeColor(c[1],c[2],c[3])
  assert((contrast(r,g,b)+.05)/(bg+.05) >= 4.5, "night ink has insufficient contrast")
end
RES = "ok"`,
});

run('the paper of the pages: the Notices page offers four papers, the choice is kept (clean is the default and is not stored), and the names are in the three languages', {
  pre: SAVED('{}'),
  body: `local p
local st = btn("Settings"); st._OnClick(st)
for i = #frames, 1, -1 do if rawget(frames[i], "paperButtons") then p = frames[i]; break end end
local pb = p.paperButtons
local first = SkaldDB.paperStyle == nil
pb.war._OnClick(pb.war)
local war = SkaldDB.paperStyle == "war"
pb.old._OnClick(pb.old)
local old = SkaldDB.paperStyle == "old"
pb.clean._OnClick(pb.clean)
local clean = SkaldDB.paperStyle == nil
local miss = {}
for _, loc in ipairs({ "enUS", "ptBR", "frFR", "esES", "esMX", "deDE" }) do
  local L = ns.LOCALES[loc]
  if type(L.OPT_PAPER) ~= "string" or type(L.PAPER_NAMES) ~= "table" or not (L.PAPER_NAMES.clean and L.PAPER_NAMES.travel and L.PAPER_NAMES.war and L.PAPER_NAMES.old) then miss[#miss + 1] = loc end
end
RES = (first and war and old and clean and #miss == 0) and "ok"
  or ("first=" .. tostring(first) .. " war=" .. tostring(war) .. " old=" .. tostring(old) .. " clean=" .. tostring(clean) .. " missing: " .. table.concat(miss, ","))`,
});

// Forever (a Mainline-family client) hides some payloads from addons as "secret values": issecretvalue says so.
// Lua 5.3 cannot make a comparison of a secret fail as the game does, so a value the mock calls secret must
// simply never be used: no page from it and no error in the chat.
const SECRETS = `SECRET = {}
function issecretvalue(v) return SECRET[v] == true end
function errorsSaid() return #(SkaldDB.errors or {}) end`;

run('Forever: a secret outcome of a boss fight is not taken as a victory, and nothing is said in the chat', {
  pre: `${SECRETS}\nfunction IsInInstance() return true, "party" end
function GetInstanceInfo() return "The Deadmines", "party", 1, "Normal", 5, 0, false, 36 end`,
  body: `SECRET[1] = true
fire("ENCOUNTER_END", 1, "Edwin VanCleef", 1, 5, 1); runTimers()
local hidden = count("boss")
SECRET[1] = nil
fire("ENCOUNTER_END", 2, "Cookie", 1, 5, 1); runTimers()
RES = (hidden == 0 and count("boss") == 1 and errorsSaid() == 0) and "ok"
  or ("secret victory pages=" .. hidden .. " plain=" .. count("boss") .. " errors=" .. errorsSaid())`,
});

run('Forever: a secret boss id is not kept, the boss page is still written', {
  pre: `${SECRETS}\nfunction IsInInstance() return true, "party" end
function GetInstanceInfo() return "The Deadmines", "party", 1, "Normal", 5, 0, false, 36 end`,
  body: `SECRET[639] = true
fire("BOSS_KILL", 639, "Edwin VanCleef"); runTimers()
RES = (count("boss") == 1 and errorsSaid() == 0) and "ok" or ("pages=" .. count("boss") .. " errors=" .. errorsSaid())`,
});

run('Forever: a secret loot line writes no page', {
  pre: `${SECRETS}\nLOOT_ITEM_SELF = "You receive loot: %s."`,
  body: `local line = "You receive loot: |cff0070dd|Hitem:555::::::::15:::::|h[Worn Hatchet]|h|r."
SECRET[line] = true
fire("CHAT_MSG_LOOT", line); runTimers()
local hidden = count("loot")
SECRET[line] = nil
fire("CHAT_MSG_LOOT", line); runTimers()
RES = (hidden == 0 and count("loot") == 1 and errorsSaid() == 0) and "ok" or ("secret=" .. hidden .. " plain=" .. count("loot") .. " errors=" .. errorsSaid())`,
});

const FOREVER = fs.readFileSync(path.join(__dirname, 'forever.lua'), 'utf8');

run('Skyborne: a level 1 character keeps the map it was born on, the Saga names it, and the race pools are found by the start of the name', {
  pre: `function UnitRace() return "Skyborne", "SkyborneAlliance", 90 end
function UnitLevel() return 1 end
C_Map.GetBestMapForUnit = function() return 2001 end
C_Map.GetMapInfo = function(id) if id == 2001 then return { name = "Zephras Isle", parentMapID = 2000, mapType = 3 } end
  if id == 2000 then return { name = "The Skyreach", parentMapID = 0, mapType = 2 } end end`,
  body: `local kept = SkaldCharDB.birthMap
function GetZoneText() return "Darkshore" end; fire("ZONE_CHANGED_NEW_AREA"); runTimers()
local saga = ns.BuildSaga()
local text = saga[1] and saga[1].text or ""
local flavored = 0
for lv = 2, 60 do function UnitLevel() return lv end; fire("PLAYER_LEVEL_UP", lv); runTimers()
  local e = SkaldCharDB.entries[#SkaldCharDB.entries]
  if e.kind == "level" and e.fl == "race_Skyborne_level" then flavored = flavored + 1 end end
RES = (kept == 2001 and text:find("Zephras Isle", 1, true) and text:find("the Skyreach", 1, true) and flavored > 0) and "ok"
  or ("birthMap=" .. tostring(kept) .. " flavored=" .. flavored .. " saga: " .. text:sub(1, 200))`,
});

run('Forever profile: a day of events, the tabs and the commands raise no error, and reputation is read with C_Reputation', {
  pre: FOREVER + `
LOOT_ITEM_SELF = "You receive loot: %s."
function UnitFactionGroup() return "Alliance", "Alliance" end
function GetInstanceInfo() return "The Deadmines", "party", 1, "Normal", 5, 0, false, 36 end`,
  body: `local before = SkaldCharDB and #SkaldCharDB.entries or 0
fire("QUEST_DETAIL"); fire("QUEST_ACCEPTED", 77); fire("QUEST_TURNED_IN", 77, 100, 0); runTimers()
function UnitLevel() return 21 end; fire("PLAYER_LEVEL_UP", 21); runTimers()
function GetZoneText() return "Darkshore" end; fire("ZONE_CHANGED_NEW_AREA"); runTimers()
fire("UPDATE_FACTION"); runTimers()
FOREVER_FACTIONS[3].reaction = 6
fire("UPDATE_FACTION"); runTimers()
fire("TAXIMAP_OPENED"); fire("SKILL_LINES_CHANGED"); fire("PLAYER_MONEY"); runTimers()
fire("CHAT_MSG_LOOT", "You receive loot: |cff0070dd|Hitem:555::::::::15:::::|h[Worn Hatchet]|h|r."); runTimers()
fire("ENCOUNTER_START", 1, "Edwin VanCleef", 1, 5); fire("ENCOUNTER_END", 1, "Edwin VanCleef", 1, 5, 1); runTimers()
fire("PLAYER_DEAD"); fire("PLAYER_UNGHOST"); fire("HEARTHSTONE_BOUND"); fire("GROUP_ROSTER_UPDATE"); runTimers()
fire("ACHIEVEMENT_EARNED", 6); fire("NEW_MOUNT_ADDED", 1); fire("CHAT_MSG_ADDON", "x", "y", "PARTY", "Someone"); runTimers()
for _, cmd in ipairs({ "report", "reader", "backup", "help" }) do SlashCmdList.SKALD(cmd); runTimers() end
local win = _G.SkaldFrame; win:Show(); if win._OnShow then win._OnShow(win) end
for _, f in ipairs(frames) do if rawget(f, "_OnClick") and type(rawget(f, "top")) == "number" then pcall(f._OnClick, f); runTimers() end end
local errs = SkaldDB.errors or {}
RES = (#errs == 0 and count("rep") == 1 and count("boss") == 1 and count("level") >= 1 and #SkaldCharDB.entries > before) and "ok"
  or ("errors: " .. table.concat(errs, " / ") .. " rep=" .. count("rep") .. " boss=" .. count("boss") .. " level=" .. count("level"))`,
});

run('a battleground: a won match is one page that counts for the goals, a lost one is told as a loss, nothing outside a field', {
  pre: `function UnitFactionGroup() return "Alliance", "Alliance" end
WINNER = nil
function GetBattlefieldWinner() return WINNER end
INSTANCE = { "Darkspear Islands", "pvp" }
function GetInstanceInfo() return INSTANCE[1], INSTANCE[2], 0, "", 15 end`,
  body: `fire("UPDATE_BATTLEFIELD_STATUS", 1); runTimers()
local early = count("bg")
WINNER = 1
fire("UPDATE_BATTLEFIELD_STATUS", 1); fire("PVP_MATCH_COMPLETE", 1, 900); fire("UPDATE_BATTLEFIELD_STATUS", 1); runTimers()
local won = count("bg")
local e
for _, x in ipairs(SkaldCharDB.entries) do if x.kind == "bg" then e = x end end
local wonText = SkaldAPI.Render(e)
NOW = NOW + 3600; WINNER = 0
fire("PVP_MATCH_COMPLETE", 0, 900); runTimers()
local l = SkaldCharDB.entries[#SkaldCharDB.entries]
local lossText = SkaldAPI.Render(l)
NOW = NOW + 3600; INSTANCE = { "Elwynn Forest", "none" }; WINNER = 1
fire("UPDATE_BATTLEFIELD_STATUS", 1); runTimers()
local inWorld = count("bg")
local winLines, lossLines = 0, 0
local P = ns.LOCALES.enUS.phrases
for _, line in ipairs(P.bgWin) do if wonText:find(line:gsub("%%s", "Darkspear Islands"), 1, true) then winLines = winLines + 1 end end
for _, line in ipairs(P.bgLoss) do if lossText:find(line:gsub("%%s", "Darkspear Islands"), 1, true) then lossLines = lossLines + 1 end end
RES = (early == 0 and won == 1 and e.won == true and l.won == false and inWorld == 2 and SkaldCharDB.stats.bgWins == 1
  and winLines == 1 and lossLines == 1 and ns.Search.GROUPS[3].kinds.bg) and "ok"
  or ("early=" .. early .. " won=" .. won .. " world=" .. inWorld .. " wins=" .. tostring(SkaldCharDB.stats.bgWins) .. " texts: " .. wonText .. " / " .. lossText)`,
});

run('the PvP tab: it appears with the first match, counts by field for good (the pages may leave), shows the totals and raises no error', {
  pre: `function UnitFactionGroup() return "Alliance", "Alliance" end
WINNER = nil
function GetBattlefieldWinner() return WINNER end
INSTANCE = { "Warsong Gulch", "pvp", 489 }
function GetInstanceInfo() return INSTANCE[1], INSTANCE[2], 0, "", 15, 0, false, INSTANCE[3] end
function GetRealZoneText(id) if id == 489 then return "Warsong Gulch" elseif id == 529 then return "Arathi Basin" end end`,
  body: `local before = btn("PvP")
WINNER = 1
fire("PVP_MATCH_COMPLETE", 1, 900); runTimers()
NOW = NOW + 3600; INSTANCE = { "Arathi Basin", "pvp", 529 }; WINNER = 0
fire("PVP_MATCH_COMPLETE", 0, 900); runTimers()
NOW = NOW + 3600; WINNER = 1
fire("PVP_MATCH_COMPLETE", 1, 900); runTimers()
local tab = btn("PvP")
local f = SkaldCharDB.stats.bgFields
local counted = f["i:489"] and f["i:489"].w == 1 and f["i:489"].l == 0 and f["i:529"] and f["i:529"].w == 1 and f["i:529"].l == 1
-- the pages of the matches leave (the cap): the count stays
local kept = {}
for _, e in ipairs(SkaldCharDB.entries) do if e.kind ~= "bg" then kept[#kept + 1] = e end end
SkaldCharDB.entries = kept
local d = ns.Pvp.Data()
local totals = d.total == 3 and d.won == 2 and d.lost == 1 and #d.fields == 2 and d.fields[1].label == "Arathi Basin"
local clicked = false
if tab then tab._OnClick(tab); ns.Pvp.refresh(); clicked = true end
RES = (before == nil and tab and counted and totals and clicked and ns.Pvp.Wanted() and SkaldDB.errors == nil) and "ok"
  or ("before=" .. tostring(before) .. " tab=" .. tostring(tab) .. " counted=" .. tostring(counted) .. " totals=" .. tostring(totals) .. " d=" .. d.total .. "/" .. d.won .. "/" .. d.lost .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

run('the PvP tab: a diary with old match pages is counted by field once, the tab is there from the login, and a character with no match has none', {
  pre: SAVED(`{ { kind = "bg", arg = "Arathi Basin", won = true, idx = 1, t = 1700000000, zone = "x" },
  { kind = "bg", arg = "Arathi Basin", won = true, idx = 1, t = 1700003600, zone = "x" },
  { kind = "bg", arg = "Arathi Basin", won = false, idx = 1, t = 1700007200, zone = "x" } }`, 'version = 3'),
  body: `local f = SkaldCharDB.stats.bgFields
local rec = f and f["n:Arathi Basin"]
local d = ns.Pvp.Data()
RES = (btn("PvP") and rec and rec.w == 2 and rec.l == 1 and d.total == 3 and d.fields[1].label == "Arathi Basin" and SkaldDB.errors == nil) and "ok"
  or ("tab=" .. tostring(btn("PvP")) .. " rec=" .. tostring(rec) .. " total=" .. d.total)`,
});

run('the PvP tab: no battleground and no tab; /skald pvp on shows it, off keeps it away even after a match, auto goes back; the probe and the commands raise no error', {
  pre: `function UnitFactionGroup() return "Alliance", "Alliance" end
function GetBattlefieldWinner() return 1 end
function GetInstanceInfo() return "Warsong Gulch", "pvp", 0, "", 15, 0, false, 489 end`,
  body: `local none = btn("PvP") == nil and not ns.Pvp.Wanted()
SlashCmdList.SKALD("pvp on")
local shown = btn("PvP") ~= nil
local d0 = ns.Pvp.Data()
local emptyOk = d0.total == 0 and #d0.fields == 0
local tab = btn("PvP"); tab._OnClick(tab); ns.Pvp.refresh()
SlashCmdList.SKALD("pvp off")
local off = ns.Pvp.Wanted() == false and not tab:IsShown()   -- the button goes away at once, no /reload
fire("PVP_MATCH_COMPLETE", 1, 900); runTimers()
local counted = ns.Pvp.Data().total == 1
SlashCmdList.SKALD("pvp auto")
local auto = ns.Pvp.Wanted() == true and tab:IsShown()
SlashCmdList.SKALD("pvp"); SlashCmdList.SKALD("pvp nonsense"); SlashCmdList.SKALD("probe realm"); SlashCmdList.SKALD("probe server")
local probe = #ns.Pvp.ProbeLines() >= 3
RES = (none and shown and emptyOk and off and counted and auto and probe and SkaldDB.errors == nil) and "ok"
  or ("none=" .. tostring(none) .. " shown=" .. tostring(shown) .. " empty=" .. tostring(emptyOk) .. " off=" .. tostring(off) .. " counted=" .. tostring(counted) .. " auto=" .. tostring(auto) .. " probe=" .. tostring(probe) .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

run('the PvP tab shows itself at the login on a server whose game rules say PvP (Forever: PvPRuleset active with 1), not with 0 nor without the rule, and off still wins', {
  pre: `Enum = Enum or {}
Enum.GameRule = { PvPRuleset = 213 }
PVP_RULE = 1
C_GameRules = { IsGameRuleActive = function(r) return r == 213 end, GetGameRuleAsFloat = function(r) if r == 213 then return PVP_RULE end return 0 end }`,
  body: `local tab = btn("PvP")
local atLogin = tab ~= nil and tab:IsShown() and ns.Pvp.PvPRealm() == true
tab._OnClick(tab); ns.Pvp.refresh()
PVP_RULE = 0
local normal = ns.Pvp.PvPRealm() == false and ns.Pvp.Wanted() == false
PVP_RULE = 1
SlashCmdList.SKALD("pvp off")
local off = ns.Pvp.Wanted() == false and not tab:IsShown()
SlashCmdList.SKALD("pvp auto")
local back = ns.Pvp.Wanted() == true and tab:IsShown()
local saved = C_GameRules; C_GameRules = nil
local without = ns.Pvp.PvPRealm() == false
C_GameRules = saved
RES = (atLogin and normal and off and back and without and SkaldDB.errors == nil) and "ok"
  or ("login=" .. tostring(atLogin) .. " normal=" .. tostring(normal) .. " off=" .. tostring(off) .. " back=" .. tostring(back) .. " without=" .. tostring(without) .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

run('/skald probe kills silently keeps kill details, stays active through tab refreshes and writes no page', {
  pre: `function UnitGUID(u) return "Player-1-ME" end
CLEU = { 0, "PARTY_KILL", false, "Player-1-ME", "Me", 0x511, 0, "Player-2-FOE", "Foe", 0x548, 0 }
function CombatLogGetCurrentEventInfo() return unpack(CLEU) end
function GetPVPLifetimeStats() return 7 end
bit = bit or { band = function(a, b) return a & b end }`,
  body: `local pages = #SkaldCharDB.entries
SlashCmdList.SKALD("probe kills")
local messages = #print_out
fire("COMBAT_LOG_EVENT_UNFILTERED")
CLEU[2] = "SPELL_DAMAGE"; fire("COMBAT_LOG_EVENT_UNFILTERED")
fire("CHAT_MSG_COMBAT_HONOR_GAIN", "Foe dies, honorable kill")
local list = SkaldDB.probeKills or {}
local k = list[1] or {}
local kill = #list == 2 and k.sub_ == "PARTY_KILL" and k.mine == true and k.destPlayer == true and k.hostile == true and k.hk == 7
local chat = list[2] and list[2].ev == "CHAT_MSG_COMBAT_HONOR_GAIN"
ns.Pvp.Ensure()
local kept = #list == 2 and SkaldDB.probeKillsOn == nil
local silent = #print_out == messages
SlashCmdList.SKALD("probe kills off")
CLEU[2] = "PARTY_KILL"; fire("COMBAT_LOG_EVENT_UNFILTERED")
local off = #list == 2 and SkaldDB.probeKillsOn == nil
RES = (kill and chat and kept and silent and off and #SkaldCharDB.entries == pages and SkaldDB.errors == nil) and "ok"
  or ("n=" .. #list .. " kill=" .. tostring(kill) .. " chat=" .. tostring(chat) .. " kept=" .. tostring(kept) .. " silent=" .. tostring(silent) .. " off=" .. tostring(off) .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

run('/skald probe kills does not resume a saved switch on login and preserves existing diagnostic records', {
  pre: FOREVER + `SkaldDB.probeKillsOn=true
SkaldDB.probeKills={{ev="previous-session",t=NOW-10}}`,
  body: `local messages=#print_out
fire("PLAYER_PVP_KILLS_CHANGED");fire("CHAT_MSG_COMBAT_HONOR_GAIN","probe test");fire("PARTY_KILL","Player-1-ME","Player-2-FOE")
ns.Pvp.Ensure();runTimers()
assert(SkaldDB.probeKillsOn==nil,"persistent probe switch survived login")
assert(#SkaldDB.probeKills==1 and SkaldDB.probeKills[1].ev=="previous-session","disabled probe collected or erased records")
assert(#print_out==messages,"disabled probe printed in chat")
assert(SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('/skald probe kills cancels delayed death samples on stop, including when immediately re-enabled, and caps silent records', {
  pre: FOREVER,
  body: `SlashCmdList.SKALD("probe kills")
fire("PLAYER_DEAD")
local records=SkaldDB.probeKills
assert(#records==1,"death sample missing")
SlashCmdList.SKALD("probe kills off")
SlashCmdList.SKALD("probe kills")
runTimers()
assert(#records==1,"sample from stopped diagnostic session survived")
local messages=#print_out
for i=1,35 do fire("CHAT_MSG_COMBAT_HONOR_GAIN","probe test") end
assert(#records==30,"diagnostic record cap changed")
assert(#print_out==messages,"record collection printed in chat")
SlashCmdList.SKALD("probe kills off")
fire("PLAYER_DEAD");runTimers()
assert(#records==30,"probe collected while disabled")
assert(SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

// An error of 5 November was read on 21 November as a new one: the list had no date, no version and no end.
run('errors are kept with the date and the version, the same one again is counted, at most twenty, and /skald errors clear forgets them', {
  body: `SkaldDB.errors = { "CatchUpLevels: an old line without a stamp" }
for i = 1, 30 do ns.NoteError("fault " .. i) end
ns.NoteError("fault 30"); ns.NoteError("fault 30")
local list = SkaldDB.errors
local last = list[#list]
local stamped = last:match("^%[%d%d%d%d%-%d%d%-%d%d %d%d:%d%d v[^%]]- x3%] fault 30$") ~= nil
local capped = #list == ns.ERRORS_MAX
local once = 0
for _, l in ipairs(list) do if l:find("fault 30", 1, true) then once = once + 1 end end
SlashCmdList.SKALD("errors")
SlashCmdList.SKALD("errors clear")
RES = (stamped and capped and once == 1 and SkaldDB.errors == nil) and "ok"
  or ("last=" .. tostring(last) .. " n=" .. #list .. " once=" .. once)`,
});

// Seen in Forever on 2026-11-23: asking for COMBAT_LOG_EVENT_UNFILTERED raised the game's "action blocked" window.
run('/skald probe kills never asks for the combat log in a client with secret values (Forever forbids it to addons)', {
  pre: FOREVER + `
ASKED = {}
local make = CreateFrame
CreateFrame = function(...) local f = make(...); local reg = f.RegisterEvent; f.RegisterEvent = function(self, ev) ASKED[ev] = true; if reg then return reg(self, ev) end end; return f end`,
  body: `SlashCmdList.SKALD("probe kills")
local honour = ASKED.CHAT_MSG_COMBAT_HONOR_GAIN and ASKED.PLAYER_PVP_KILLS_CHANGED
SlashCmdList.SKALD("probe kills off")
RES = (not ASKED.COMBAT_LOG_EVENT_UNFILTERED and honour and SkaldDB.errors == nil) and "ok"
  or ("cleu=" .. tostring(ASKED.COMBAT_LOG_EVENT_UNFILTERED) .. " honour=" .. tostring(honour))`,
});

// Asked on 2026-11-25: a death to an Alliance player in the open world left nothing but the death page.
run('/skald probe kills also keeps what the client says at the death of the player (target, hostile players near, death recap)', {
  pre: FOREVER + `
function UnitExists(u) return u == "target" or u == "nameplate3" end
function UnitIsPlayer(u) return u == "target" or u == "nameplate3" end
function UnitName(u) return u == "target" and "Foe" or "Other" end
function UnitCanAttack(a, u) return true end
function DeathRecap_HasEvents() return true end
C_DeathInfo = { GetSelfResurrectOptions = function() return {} end }`,
  body: `SlashCmdList.SKALD("probe kills")
fire("PLAYER_DEAD")
local r = (SkaldDB.probeKills or {})[1] or {}
local seen = r.ev == "PLAYER_DEAD" and type(r.target) == "string" and r.target:find("^Foe") and r.target:find("hostile$")
  and type(r.hostileNear) == "string" and r.hostileNear:find("Other", 1, true)
  and type(r.recap) == "string" and r.recap:find("DeathRecap_HasEvents=true", 1, true) and r.recap:find("C_DeathInfo:", 1, true)
SlashCmdList.SKALD("probe kills off")
RES = (seen and SkaldDB.errors == nil) and "ok"
  or ("target=" .. tostring(r.target) .. " near=" .. tostring(r.hostileNear) .. " recap=" .. tostring(r.recap) .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

// Seen in Forever on 2026-11-25: one kill in Stonetalon fired PLAYER_PVP_KILLS_CHANGED twice and one honour line, and the
// JxJ tab counted nothing of the open world.
run('open-world kills and honour are counted by zone from the game\'s own count (two events of one kill count one), never inside a battleground', {
  pre: FOREVER + `
HK = 5
function GetPVPLifetimeStats() return HK end
INSIDE = false
function IsInInstance() return INSIDE, INSIDE and "pvp" or "none" end`,
  body: `ns.Pvp.Ensure()
local base = SkaldCharDB.worldPvp and SkaldCharDB.worldPvp.base == 5
HK = 6
fire("PLAYER_PVP_KILLS_CHANGED", "player"); fire("PLAYER_PVP_KILLS_CHANGED", "player")
fire("CHAT_MSG_COMBAT_HONOR_GAIN", "Você obteve 8 Pontos de Honra.")
local w = ns.Pvp.World()
local one = w.k == 1 and w.h == 8 and #w.rows == 1
INSIDE = true; HK = 9
fire("PLAYER_PVP_KILLS_CHANGED", "player"); fire("CHAT_MSG_COMBAT_HONOR_GAIN", "You have been awarded 30 honor points.")
INSIDE = false
local w2 = ns.Pvp.World()
local bgOut = w2.k == 1 and w2.h == 8 and SkaldCharDB.worldPvp.base == 9
local wanted = ns.Pvp.Wanted()
SlashCmdList.SKALD("pvp demo"); local demo = ns.Pvp.World().k > 0; SlashCmdList.SKALD("pvp demo")
RES = (base and one and bgOut and wanted and demo and SkaldDB.errors == nil) and "ok"
  or ("base=" .. tostring(base) .. " one=" .. tostring(one) .. " k=" .. w.k .. " h=" .. w.h .. " rows=" .. #w.rows .. " bgOut=" .. tostring(bgOut) .. " wanted=" .. tostring(wanted) .. " demo=" .. tostring(demo) .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

// G3 of the Guild Chronicle (2026-11-25): a real contribution goes out on the guild channel, a second client keeps it, a copy that
// comes again changes nothing, a newer revision replaces it and a group channel is not kept.
run('/skald chronicle share on + send: a contribution is sent on GUILD, kept once by the other client, replaced by a newer revision, never kept from a group channel', {
  pre: FOREVER + `
CLOCK = 100; function GetTime() return CLOCK end
function IsInGuild() return true end
function GetGuildInfo(u) if u == "player" then return "Pena" end end
SENT = {}
C_ChatInfo.SendAddonMessage = function(prefix, text, channel) SENT[#SENT + 1] = { prefix, text, channel }; return 0 end
function drain() for i = 1, 60 do CLOCK = CLOCK + 1; runTimers() end end
function replay(from, channel, list) for _, m in ipairs(list) do fire("CHAT_MSG_ADDON", m[1], m[2], channel, from) end end
function chunks(first) local out = {}; for i = first, #SENT do if SENT[i][3] == "GUILD" then out[#out + 1] = SENT[i] end end; return out end
function kept() local n = 0; for _ in pairs((SkaldDB.chronicle or {}).Pena and SkaldDB.chronicle.Pena.contribs or {}) do n = n + 1 end; return n end`,
  body: `-- sharing is on by default: nothing is sent at the login, and off (kept as false) refuses a send
local quiet = #SENT == 0 and ns.CommsLive ~= nil
SlashCmdList.SKALD("chronicle share off")
SlashCmdList.SKALD("chronicle send")
local refused = quiet and #SENT == 0 and SkaldDB.chronicleNet == false
SlashCmdList.SKALD("chronicle share on")
SlashCmdList.SKALD("chronicle send")
drain()
local first = chunks(1)
local own = kept() == 1
replay("Friend-Other", "GUILD", first)
local heard = kept() == 2
replay("Friend-Other", "GUILD", first)
local once = kept() == 2
local mark = #SENT + 1
SlashCmdList.SKALD("chronicle send new")
drain()
local second = chunks(mark)
replay("Friend-Other", "GUILD", second)
local friend
for k, c in pairs(SkaldDB.chronicle.Pena.contribs) do if c.by == "Friend-Other" then friend = c end end
local replaced = kept() == 2 and friend and friend.rev == 2
replay("Stranger-Other", "PARTY", second)
local party = kept() == 2
local log = table.concat((function() local t = {}; for _, e in ipairs(SkaldDB.chronicleLog or {}) do t[#t + 1] = e.line end; return t end)(), "\\n")
local logged = log:find("queued chron", 1, true) and log:find("sent chron", 1, true) and log:find(": added", 1, true) and log:find(": replaced", 1, true) and log:find("not kept", 1, true)
local status = ns.ChronicleTab.NetStatus()
SlashCmdList.SKALD("chronicle share off")
local off = ns.CommsLive == nil and SkaldDB.chronicleNet == false
RES = (refused and #first > 0 and own and heard and once and replaced and party and logged and #status >= 2 and off and SkaldDB.errors == nil) and "ok"
  or ("refused=" .. tostring(refused) .. " first=" .. #first .. " own=" .. tostring(own) .. " heard=" .. tostring(heard) .. " once=" .. tostring(once) .. " replaced=" .. tostring(replaced) .. " party=" .. tostring(party) .. " logged=" .. tostring(logged) .. " off=" .. tostring(off) .. " kept=" .. kept() .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]) .. "\\n" .. log)`,
});

// Asked on 2026-11-26: test the sharing alone, with the copy of our own message that the guild channel sends back.
run('/skald chronicle send echo: our own echo on GUILD is kept in the test book only, a copy is stale, echo new replaces, and outside the test our echo is ignored', {
  pre: FOREVER + `
CLOCK = 100; function GetTime() return CLOCK end
function IsInGuild() return true end
function GetGuildInfo(u) if u == "player" then return "Pena" end end
SENT = {}
C_ChatInfo.SendAddonMessage = function(prefix, text, channel) SENT[#SENT + 1] = { prefix, text, channel }; return 0 end
function drain() for i = 1, 60 do CLOCK = CLOCK + 1; runTimers() end end
function echo(first) for i = first, #SENT do fire("CHAT_MSG_ADDON", SENT[i][1], SENT[i][2], "GUILD", "Tester-Realm") end end
function count(t) local n = 0; for _ in pairs(t and t.contribs or {}) do n = n + 1 end; return n end`,
  body: `SlashCmdList.SKALD("chronicle share on")
SlashCmdList.SKALD("chronicle send echo"); drain(); echo(1)
local e = SkaldDB.chronicleEcho
local kept = count(e) == 1 and count((SkaldDB.chronicle or {}).Pena) == 0
local m = #SENT + 1
SlashCmdList.SKALD("chronicle send echo"); drain(); echo(m)
m = #SENT + 1
SlashCmdList.SKALD("chronicle send echo new"); drain(); echo(m)
local c; for _, x in pairs(e.contribs) do c = x end
local replaced = count(e) == 1 and c.rev == 2
CLOCK = CLOCK + 1000
m = #SENT + 1
SlashCmdList.SKALD("chronicle send"); drain(); echo(m)
local ignored = count(SkaldDB.chronicleEcho) == 1 and count(SkaldDB.chronicle.Pena) == 1
local log = {}; for _, x in ipairs(SkaldDB.chronicleLog or {}) do log[#log + 1] = x.line end; log = table.concat(log, "\\n")
local seen = log:find("echo chron", 1, true) and log:find(": stale", 1, true) and log:find(": replaced", 1, true)
SlashCmdList.SKALD("chronicle echo clear")
RES = (kept and replaced and ignored and seen and SkaldDB.chronicleEcho == nil and SkaldDB.errors == nil) and "ok"
  or ("kept=" .. tostring(kept) .. " replaced=" .. tostring(replaced) .. " ignored=" .. tostring(ignored) .. " seen=" .. tostring(seen) .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]) .. "\\n" .. log)`,
});

// G4 (2026-12-04): the Chronicle tab shows the guild's real book once sharing is on.
const LIVE_BOOK = FOREVER + `
CLOCK = 100; function GetTime() return CLOCK end
function IsInGuild() return true end
function GetGuildInfo(u) if u == "player" then return "Pena" end end
SENT = {}
C_ChatInfo.SendAddonMessage = function(prefix, text, channel) SENT[#SENT + 1] = { prefix, text, channel }; return 0 end
function drain() for i = 1, 60 do CLOCK = CLOCK + 1; runTimers() end end
function txt(fs) return fs and (rawget(fs, "_text") or (fs.GetText and fs:GetText())) or nil end
function click(b) local f = rawget(b, "_OnClick") or (b.GetScript and b:GetScript("OnClick")); f(b) end
function shown(r) local s = rawget(r, "_shown"); if s == nil and r.IsShown then return r:IsShown() end; return s end`;
run('Chronicle: a notice once for a new expedition out of the instance (none inside, none once decided), a click opens the tab; sharing counts for the feats once per expedition', {
  pre: LIVE_BOOK + `
NOTICES = {}
INSIDE = true
function IsInInstance() return INSIDE end`,
  body: `local C = ns.ChronicleTab
ns.ShowNotice = function(title, body, lines, secs, e) NOTICES[#NOTICES + 1] = { title = title, body = body, e = e } end
local t0 = NOW - 3600
table.insert(SkaldCharDB.entries, { kind = "dungeon", arg = "The Deadmines", iid = 36, t = t0 - 60 })
table.insert(SkaldCharDB.entries, { kind = "boss", arg = "Rhahk'Zor", enc = 1, iid = 36, t = t0, tries = 1 })
C.CheckNew()
local quietInside = #NOTICES == 0
INSIDE = false
C.CheckNew(); C.CheckNew()
local once = #NOTICES == 1 and NOTICES[1].e.section == "chronicle" and (NOTICES[1].body or "") ~= "" and NOTICES[1].title == ns.LOCALES.enUS.CHRONICLE.NEW_TITLE
-- shared with a memory: counted once, whatever the revisions; the first feat of the Chronicle is reached
C.NetSend("new", "We came back.")
drain()
C.NetSend("new", "We came back again.")
drain()
local f = C.GoalFacts()
local counted = f.chronShared == 1 and f.chronNotes == 1 and f.chronChapters == 1 and f.chronVoices == 1
ns.CheckGoals()
local feat = SkaldCharDB.goals and SkaldCharDB.goals.chron1 ~= nil and SkaldCharDB.goals.chron5 == nil
-- a second dungeon, kept for yourself: no notice after the choice
table.insert(SkaldCharDB.entries, { kind = "boss", arg = "Gnome", enc = 3, iid = 90, t = NOW - 60, tries = 1 })
C.CheckNew()
local second = #NOTICES == 2 and C.selected ~= nil   -- the newer dungeon has its own notice, and the tab opens on it
C.LiveAction("private", "")
C.CheckNew()
local decided = second and #NOTICES == 2 and C.OwnState(C.selected) == "private"
RES = (quietInside and once and counted and feat and decided and SkaldDB.errors == nil) and "ok"
  or ("inside=" .. tostring(quietInside) .. " once=" .. tostring(once) .. " counted=" .. tostring(counted) .. " (" .. f.chronShared .. "/" .. f.chronNotes .. "/" .. f.chronChapters .. "/" .. f.chronVoices .. ") feat=" .. tostring(feat) .. " decided=" .. tostring(decided) .. " n=" .. #NOTICES .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});
run('Chronicle G4: share on shows the live book; a blank book, then your dungeon shared with a note, a guildmate joining the same chapter and a second chapter turned by the corners', {
  pre: LIVE_BOOK,
  body: `local C = ns.ChronicleTab
SlashCmdList.SKALD("chronicle share on")
local P = C.panel
local tab = P ~= nil and btn("Chronicle") ~= nil
local blank = tab and C.LiveView().empty == true and C.LiveView().own == nil
local t0 = NOW - 3600
table.insert(SkaldCharDB.entries, { kind = "dungeon", arg = "The Deadmines", iid = 36, t = t0 - 60 })
table.insert(SkaldCharDB.entries, { kind = "boss", arg = "Rhahk'Zor", enc = 1, iid = 36, t = t0, tries = 1 })
table.insert(SkaldCharDB.entries, { kind = "boss", arg = "Sneed", enc = 2, iid = 36, t = t0 + 600, tries = 2 })
C.Refresh()
local preview = C.LiveView().own ~= nil and shown(P.actions.share)
P.noteBox:SetText("We came back for Sneed.")
click(P.actions.share)
drain()
local v = C.LiveView()
local sent = #SENT > 0 and v.count == 1 and v.ownState == "sent"
local mine; for _, c in pairs(SkaldDB.chronicle.Pena.contribs) do mine = c end
local noted = mine and mine.note == "We came back for Sneed." and mine.bosses[2].n == "Sneed"
-- a guildmate of the same run: Sneed in common, a boss of their own the reader never met (only its carried name)
local friend = ns.Chronicle.Build({ { kind = "boss", arg = "Sneed", enc = 2, iid = 36, t = t0 + 620 }, { kind = "boss", arg = "Edwin VanCleef", enc = 3, iid = 36, t = t0 + 1500 } }, { note = "VanCleef fell at last." })
C.OnMessage("chron", friend, "Friend Other", "GUILD", "77")
v = C.LiveView()
local joined = v.count == 1 and #v.bosses == 3 and v.bosses[3] == "Edwin VanCleef" and #v.memories == 2
local names = {}; for _, m in ipairs(v.memories) do names[#names + 1] = m.by .. "=" .. m.state end; table.sort(names)
local who = table.concat(names, ",") == "Friend Other=received,Tester=sent"   -- Forever names have a surname: kept whole
-- another expedition: a second chapter, the newest first, turned with the corners
local other = ns.Chronicle.Build({ { kind = "boss", arg = "Mutanus", enc = 9, iid = 43, t = NOW - 60 } })
C.OnMessage("chron", other, "Friend Other", "GUILD", "78")
-- a test contribution (fixture bosses only) proves the channel and stays out of the book
local probe = ns.Chronicle.Build({ { kind = "boss", iid = 36, enc = 900001, t = NOW } }, { note = "A test." })
C.OnMessage("chron", probe, "Someone Else", "GUILD", "79")
-- the contents (page 0): your expedition shared, the two chapters of the book; a click on a chapter opens it
C.page = 0; C.Refresh()
local contents = C.LiveView()
local S = C.summary
local listed = contents.summary == true and #contents.chapterRows == 2 and #contents.expeditions == 1
  and contents.expeditions[1].state == "sent" and shown(S) and not shown(P) and shown(S.chapters[2]) and not shown(S.chapters[3])
  and txt(S.mine[1].meta):find("Shared", 1, true) ~= nil
click(S.chapters[1])
local opened = C.page == 1 and shown(P) and not shown(S)
local first = C.LiveView()
local pager = { Turn = function(d) C.page = (C.page or 1) + d; C.Refresh() end }
pager.Turn(1)
local second = C.LiveView()
local paged = listed and opened and first.count == 2 and first.bosses[1] == "Mutanus" and second.index == 2 and second.bosses[1] == "Rhahk'Zor"
local label = txt(P.status) == "Sent"
RES = (tab and blank and preview and sent and noted and joined and who and paged and SkaldDB.errors == nil) and "ok"
  or ("tab=" .. tostring(tab) .. " blank=" .. tostring(blank) .. " preview=" .. tostring(preview) .. " sent=" .. tostring(sent) .. " state=" .. tostring(v.ownState) .. " noted=" .. tostring(noted) .. " joined=" .. tostring(joined) .. " who=" .. table.concat(names, ",") .. " paged=" .. tostring(paged) .. " label=" .. tostring(txt(P.status)) .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

// Seen in Forever on 2026-12-04: the guild is told a few seconds after the login, so the tab never came.
run('Chronicle G4: with sharing on, a guild told after the login still brings the tab', {
  pre: LIVE_BOOK + `
SkaldDB.chronicleNet = true
GUILDNOW = false
function IsInGuild() return GUILDNOW end
function GetGuildInfo(u) if u == "player" and GUILDNOW then return "Pena" end end`,
  body: `local C = ns.ChronicleTab
local before = not C.tabShown
GUILDNOW = true
fire("PLAYER_GUILD_UPDATE", "player")
local after = C.tabShown == true and btn("Chronicle") ~= nil and C.panel ~= nil
RES = (before and after and SkaldDB.errors == nil) and "ok" or ("before=" .. tostring(before) .. " after=" .. tostring(after))`,
});

run('Chronicle G4: keep for me sends nothing; dismiss sends nothing; the demo opens over the live book and leaving it brings the live book back', {
  pre: LIVE_BOOK,
  body: `local C = ns.ChronicleTab
SlashCmdList.SKALD("chronicle share on")
local P = C.panel
table.insert(SkaldCharDB.entries, { kind = "boss", arg = "Lady Anacondra", enc = 5, iid = 43, t = NOW - 900, tries = 1 })
C.Refresh()
click(P.actions.private)
drain()
local v = C.LiveView()
local private = #SENT == 0 and v.count == 1 and v.ownState == "private"
click(P.actions.dismiss)
drain()
local dismissed = #SENT == 0 and C.LiveView().ownState == "dismissed"
SlashCmdList.SKALD("chronicle demo")
local demo = txt(P.feedback) ~= nil and C.demo == true and #SENT == 0
SlashCmdList.SKALD("chronicle off")
local back = C.demo == nil and C.Wanted() == true and C.LiveView().count == 1
SlashCmdList.SKALD("chronicle share off")
local gone = C.Wanted() == false
RES = (private and dismissed and demo and back and gone and SkaldDB.errors == nil) and "ok"
  or ("private=" .. tostring(private) .. " dismissed=" .. tostring(dismissed) .. " demo=" .. tostring(demo) .. " back=" .. tostring(back) .. " gone=" .. tostring(gone) .. " sent=" .. #SENT .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

run('/skald pvp demo draws the tab with example numbers, writes nothing in the diary, and leaving it puts the tab as it was', {
  body: `local before = ns.Pvp.Wanted()
local entriesBefore, statsBefore = #SkaldCharDB.entries, SkaldCharDB.stats.bgFields
SlashCmdList.SKALD("pvp demo")
local tab = btn("PvP")
local on = ns.Pvp.demo == true and tab ~= nil and tab:IsShown()
local d = ns.Pvp.Data()
local sample = d.total > 10 and #d.fields >= 3 and #ns.Pvp.Recent() == 5 and ns.Pvp.HonorableKills() == 1234
tab._OnClick(tab); ns.Pvp.refresh()
local clean = #SkaldCharDB.entries == entriesBefore and SkaldCharDB.stats.bgFields == statsBefore
SlashCmdList.SKALD("pvp demo")
local off = ns.Pvp.demo == nil and ns.Pvp.Wanted() == before and not tab:IsShown() and ns.Pvp.Data().total == 0
RES = (before == false and on and sample and clean and off and SkaldDB.errors == nil) and "ok"
  or ("before=" .. tostring(before) .. " on=" .. tostring(on) .. " sample=" .. tostring(sample) .. " clean=" .. tostring(clean) .. " off=" .. tostring(off) .. " err=" .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

const RIVAL_API = `ME="Player-91-00000001"; FOE="Player-91-00000002"; OTHER="Player-92-00000002"
RECAP_ID=1; RECAP_ROWS={}; UNITS={target={guid=FOE,name="Kyuse"}}
function UnitGUID(u) return u=="player" and ME or (UNITS[u] and UNITS[u].guid) end
function UnitName(u) if not u or u=="player" then return "Tester" end; local v=UNITS[u]; if v then return v.name,v.realm end end
function UnitIsPlayer(u) return u=="player" or (UNITS[u]~=nil and UNITS[u].player~=false) end
function UnitCanAttack(a,u) return UNITS[u]~=nil and UNITS[u].hostile~=false end
function GetDeathRecapLink() return "|Hdeath:"..RECAP_ID.."|h[Death]|h" end
function DeathRecap_GetEvents() return RECAP_ROWS end`;

run('blood debts: Forever records the fatal identity, repeated falls stay open, only the player killing that GUID closes once and writes a page', {
  pre: FOREVER + RIVAL_API,
  body: `RECAP_ID=2; RECAP_ROWS={{event="SPELL_DAMAGE",sourceGUID=FOE,sourceName="Kyuse"}}
fire("PLAYER_DEAD"); fire("PLAYER_DEAD"); runTimers()
local w=SkaldCharDB.worldPvp
assert(w.rivals[FOE] and w.rivals[FOE].pending and w.rivals[FOE].deaths==1, "missing or duplicate debt")
assert(ns.Pvp.Wanted() and count("revenge")==0, "debt not visible or premature revenge")
fire("PARTY_KILL",OTHER,FOE); fire("PARTY_KILL",ME,OTHER)
assert(w.rivals[FOE].pending and count("revenge")==0, "a different player or homonym settled the debt")
fire("PLAYER_UNGHOST"); NOW=NOW+60; RECAP_ID=3
fire("PLAYER_DEAD");runTimers()
assert(w.rivals[FOE].deaths==2 and ns.Pvp.RivalData().pending==1, "repeat fall opened another debt")
fire("PLAYER_UNGHOST");NOW=NOW+60
fire("PARTY_KILL",ME,FOE);fire("PARTY_KILL",ME,FOE)
assert(not w.rivals[FOE].pending and w.rivals[FOE].revenges==1 and w.revengeTotal==1 and count("revenge")==1, "revenge duplicated or missing")
local e=SkaldCharDB.entries[#SkaldCharDB.entries]
assert(e.kind=="revenge" and e.rival==FOE and e.arg=="Kyuse" and SkaldAPI.Render(e):find("Kyuse",1,true), "diary omitted rival")
local reader=table.concat(SkaldAPI.BuildExport("reader","all")," ")
assert(reader:find("revenge",1,true) and reader:find("Kyuse",1,true),"Reader omitted revenge")
assert(ns.Search.GROUPS[3].kinds.revenge, "revenge absent from battle search")
assert(#ns.Search.Run(SkaldCharDB.entries,"Kyuse",{})==1, "revenge not searchable")
assert(SkaldAPI.EventIconPath("revenge",e):find("ev_bg",1,true), "battle icon missing")
NOW=NOW+60;RECAP_ID=4;fire("PLAYER_DEAD");runTimers()
assert(w.rivals[FOE].pending and w.rivals[FOE].deaths==3, "rivalry did not reopen")
fire("PLAYER_UNGHOST");NOW=NOW+60;fire("PARTY_KILL",ME,FOE)
assert(w.revengeTotal==2 and count("revenge")==2, "second revenge lost")
assert(SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('blood debts: recap names require one recent hostile-player identity; stale recaps, other names, ambiguous names and environmental deaths open no debt', {
  pre: FOREVER + RIVAL_API,
  body: `RECAP_ROWS={{event="SPELL_DAMAGE",sourceName="Kyuse"}}
fire("PLAYER_DEAD");runTimers()
assert(next(SkaldCharDB.worldPvp.rivals)==nil,"old recap attributed to current death")
fire("PLAYER_UNGHOST");RECAP_ID=2;UNITS.nameplate1={guid=OTHER,name="Kyuse"}
fire("PLAYER_DEAD");runTimers()
assert(next(SkaldCharDB.worldPvp.rivals)==nil,"ambiguous name guessed")
fire("PLAYER_UNGHOST");RECAP_ID=3;RECAP_ROWS[1].sourceName="Someone else"
fire("PLAYER_DEAD");runTimers()
assert(next(SkaldCharDB.worldPvp.rivals)==nil,"selected target guessed as killer")
fire("PLAYER_UNGHOST");RECAP_ID=4;RECAP_ROWS[1]={event="ENVIRONMENTAL_DAMAGE",sourceGUID=FOE,sourceName="Kyuse"}
fire("PLAYER_DEAD");runTimers()
assert(next(SkaldCharDB.worldPvp.rivals)==nil,"environmental death became a debt")
fire("PLAYER_UNGHOST");RECAP_ID=5;UNITS.nameplate1=nil;NOW=NOW+20
RECAP_ROWS[1]={event="SPELL_DAMAGE",sourceName="Kyuse"}
fire("PLAYER_DEAD");runTimers()
assert(SkaldCharDB.worldPvp.rivals[FOE].pending,"unique fatal name was not resolved")
assert(SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('blood debts: secret identifiers and names, arena/battleground deaths, other party kills and callbacks from a cleared diary never settle or invent debts', {
  pre: FOREVER + RIVAL_API + `
ASKED={}
local make=CreateFrame
CreateFrame=function(...) local f=make(...);f.RegisterEvent=function(self,event) ASKED[event]=true end;return f end`,
  body: `assert(not ASKED.COMBAT_LOG_EVENT_UNFILTERED and ASKED.PARTY_KILL,"restricted combat log requested or own event omitted")
local hidden={};FOREVER_SECRET[hidden]=true
RECAP_ID=2;RECAP_ROWS={{event="SPELL_DAMAGE",sourceGUID=hidden,sourceName="Kyuse"}}
fire("PLAYER_DEAD");fire("PARTY_KILL",hidden,FOE);fire("PARTY_KILL",ME,hidden);runTimers()
assert(next(SkaldCharDB.worldPvp.rivals)==nil,"secret payload was used")
fire("PLAYER_UNGHOST");RECAP_ID=3;RECAP_ROWS[1]={event="SPELL_DAMAGE",sourceName=hidden}
fire("PLAYER_DEAD");runTimers()
assert(next(SkaldCharDB.worldPvp.rivals)==nil,"secret name was used")
fire("PLAYER_UNGHOST");RECAP_ID=4;RECAP_ROWS[1]={event="SPELL_DAMAGE",sourceGUID=FOE,sourceName="Kyuse"}
function IsInInstance() return true,"arena" end
fire("PLAYER_DEAD");runTimers()
assert(next(SkaldCharDB.worldPvp.rivals)==nil,"arena debt recorded")
function IsInInstance() return false,"none" end
fire("PLAYER_UNGHOST");RECAP_ROWS={};fire("PLAYER_DEAD")
SkaldCharDB.worldPvp={zones={},rivals={}};RECAP_ID=5
RECAP_ROWS={{event="SPELL_DAMAGE",sourceGUID=FOE,sourceName="Kyuse"}};runTimers()
assert(next(SkaldCharDB.worldPvp.rivals)==nil,"old callback polluted fresh diary")
assert(count("revenge")==0 and SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('blood debts: the Classic combat log links a confirmed fatal blow to death and confirms the later kill without duplicates', {
  pre: RIVAL_API + `
CLEU={}
function CombatLogGetCurrentEventInfo() return unpack(CLEU) end`,
  body: `CLEU={0,"SWING_DAMAGE",false,FOE,"Kyuse",0x548,0,ME,"Tester",0x511,0,200,20}
fire("COMBAT_LOG_EVENT_UNFILTERED")
assert(ns.Pvp.RivalData().pending==0,"damage alone opened debt")
CLEU={0,"UNIT_DIED",false,nil,nil,nil,nil,ME,"Tester",0x511,0}
fire("COMBAT_LOG_EVENT_UNFILTERED");fire("PLAYER_DEAD");runTimers()
assert(ns.Pvp.RivalData().pending==1,"fatal blow not attributed")
fire("PLAYER_UNGHOST");NOW=NOW+60
CLEU={0,"PARTY_KILL",false,ME,"Tester",0x511,0,FOE,"Kyuse",0x548,0}
fire("COMBAT_LOG_EVENT_UNFILTERED");fire("PARTY_KILL",ME,FOE)
assert(count("revenge")==1 and ns.Pvp.RivalData().total==1,"dual kill signals duplicated revenge")
assert(SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('blood debts: persistence, diary archives and backups preserve pending/completed rivals; an empty new diary starts with no debt', {
  pre: FOREVER + RIVAL_API,
  body: `RECAP_ID=2;RECAP_ROWS={{event="SPELL_DAMAGE",sourceGUID=FOE,sourceName="Kyuse"}}
fire("PLAYER_DEAD");runTimers()
local saved=ns.Backup.Serialize(SkaldCharDB.worldPvp)
local decoded=ns.Backup.Deserialize(saved)
assert(decoded and decoded.rivals[FOE].pending and decoded.rivals[FOE].name=="Kyuse","backup omitted rival")
local old=ns.Pvp.Rivals
old.frame:SetScript("OnEvent",nil)
assert(load(PV,"=reloaded PvP"))("Skald",ns);ns.Pvp.Ensure()
assert(ns.Pvp.RivalData().pending==1,"reload lost pending debt")
local db=SkaldCharDB
db.previous={{guid=db.guid,t=NOW,entries=db.entries,visited=db.visited,stats=db.stats,state=ns.Backup.Capture(db)}}
ns.ResetJournal(db)
assert(ns.Pvp.RivalData().pending==0,"clear kept old debts")
assert(ns.RestoreLatestArchive(),"archive not restored")
assert(ns.Pvp.RivalData().pending==1,"archive lost debts")
fire("PLAYER_UNGHOST");NOW=NOW+60;fire("PARTY_KILL",ME,FOE)
assert(ns.Pvp.RivalData().total==1 and count("revenge")==1,"restored debt could not be settled")
assert(SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('blood debts: modern recap APIs, a first recap with no baseline and the player\'s pet are handled without stale attribution', {
  pre: FOREVER + RIVAL_API + `
UPTIME=100
function GetTime() return UPTIME end
GetDeathRecapLink=nil;DeathRecap_GetEvents=nil
READY_RECAP=false
C_DeathRecap={GetRecapLink=function() if READY_RECAP then return "|Hdeath:"..RECAP_ID.."|h[x]|h" end end,
 GetRecapEvents=function() return RECAP_ROWS end}`,
  body: `READY_RECAP=true;RECAP_ID=2
RECAP_ROWS={{event="SPELL_DAMAGE",sourceGUID=FOE,sourceName="Kyuse",timestamp=10}}
fire("PLAYER_DEAD");runTimers()
assert(ns.Pvp.RivalData().pending==0,"first old recap accepted without baseline")
RECAP_ROWS[1].timestamp=100;runTimers()
ns.Pvp.Rivals.TryRecap(ns.Pvp.Rivals.death)
assert(ns.Pvp.RivalData().pending==1,"fresh first recap ignored")
fire("PLAYER_UNGHOST");UNITS.pet={guid="Pet-91-00000001",name="Wolf",player=false}
NOW=NOW+60;fire("PARTY_KILL",UNITS.pet.guid,FOE)
assert(ns.Pvp.RivalData().total==1 and count("revenge")==1,"own pet kill did not settle debt")
local p=CreateFrame("Frame");local refresh=ns.Pvp.Build(p)
refresh();p.subs[1].rivalLink._OnClick(p.subs[1].rivalLink)
assert(p.rivalPanel:IsShown() and p.rivalPanel.rows[1].rival.guid==FOE,"rival page missing")
local chosen
SkaldAPI.OpenEntry=function(e) chosen=e end
p.rivalPanel.rows[1]._OnClick(p.rivalPanel.rows[1])
assert(chosen and chosen.kind=="revenge" and chosen.rivalWin==1,"fulfilled debt did not open its diary page")
assert(SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('blood debts: rival storage is bounded, completed records can leave while totals survive, and unresolved debts are retained', {
  pre: FOREVER + RIVAL_API,
  body: `local R=ns.Pvp.Rivals
local w=SkaldCharDB.worldPvp
w.revengeTotal=500
for i=1,R.MAX_RIVALS do
 local guid=string.format("Player-1-%08X",i)
 w.rivals[guid]={guid=guid,name="Rival "..i,pending=true,lastDeath=NOW,deaths=1,revenges=0}
end
local first="Player-1-00000001"
w.rivals[first].pending=false;w.rivals[first].wonAt=NOW-100
RECAP_ID=2;RECAP_ROWS={{event="SPELL_DAMAGE",sourceGUID=FOE,sourceName="Kyuse"}}
fire("PLAYER_DEAD");runTimers()
assert(w.rivals[first]==nil and w.rivals[FOE] and #ns.Pvp.RivalData().rows==R.MAX_RIVALS,"closed entry not replaced")
assert(w.revengeTotal==500,"aggregate history was lost with a row")
fire("PLAYER_UNGHOST");RECAP_ID=3;RECAP_ROWS[1].sourceGUID=OTHER
fire("PLAYER_DEAD");runTimers()
assert(w.rivals[OTHER]==nil and w.rivals[FOE].pending and #ns.Pvp.RivalData().rows==R.MAX_RIVALS,"open debts evicted or limit exceeded")
assert(SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('blood debts: a delayed recap reconciles an already confirmed posthumous kill once, including an older unresolved debt', {
  pre: FOREVER + RIVAL_API,
  body: `RECAP_ROWS={};RECAP_ID=2
fire("PLAYER_DEAD");fire("PARTY_KILL",ME,FOE);fire("PARTY_KILL",ME,FOE)
assert(count("revenge")==0,"unknown death prematurely attributed")
RECAP_ROWS={{event="SPELL_DAMAGE",sourceGUID=FOE,sourceName="Kyuse"}};runTimers()
assert(count("revenge")==1 and ns.Pvp.RivalData().pending==0,"posthumous revenge left a false debt")
fire("PLAYER_UNGHOST");NOW=NOW+60;RECAP_ID=3;fire("PLAYER_DEAD");runTimers()
assert(ns.Pvp.RivalData().pending==1,"new debt missing")
fire("PLAYER_UNGHOST");NOW=NOW+60;RECAP_ID=4;RECAP_ROWS={}
fire("PLAYER_DEAD");fire("PARTY_KILL",ME,FOE);fire("PARTY_KILL",ME,FOE)
RECAP_ROWS={{event="SPELL_DAMAGE",sourceGUID=FOE,sourceName="Kyuse"}};runTimers()
assert(count("revenge")==2 and ns.Pvp.RivalData().total==2 and ns.Pvp.RivalData().pending==0,"recap repaid one kill twice")
assert(SkaldCharDB.worldPvp.rivals[FOE].deaths==3,"late death not preserved")
assert(SkaldDB.errors==nil,tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('war frontispiece: earlier lifetime kills are remembered without inventing territory history, and live records replace the empty composition', {
  pre: `HK = 3
function GetPVPLifetimeStats() return HK end`,
  body: `local p=CreateFrame("Frame")
local refresh=ns.Pvp.Build(p)
refresh()
local world=p.subs[1]
assert(world.remembered:IsShown() and world.remembered:GetText()=="3", "lifetime history missing")
for _,r in ipairs(world.summaryRegions) do assert(not r:IsShown(), "empty view contains scoreboard or map") end
for _,r in ipairs(world.emptyRegions) do assert(r:IsShown(), "frontispiece region hidden") end
assert(world.place:GetText()=="" and #ns.Pvp.World().rows==0, "past kills invented a territory")
SkaldCharDB.worldPvp={zones={[1442]={k=1,h=8}}}
refresh()
assert(world.map:IsShown() and world.map._w==310 and world.map._h==170, "known map missing")
assert(not world.remembered:IsShown(), "lifetime count mixed with world totals")
for _,r in ipairs(world.emptyRegions) do assert(not r:IsShown(), "frontispiece overlaps recorded history") end
SkaldCharDB.worldPvp.zones={[2]={k=1,h=8}}
refresh()
assert(world.map._w==100 and world.map._h==100, "fallback compass stretched")
SkaldCharDB.worldPvp.zones={};HK=0;refresh()
assert(not world.remembered:IsShown(), "empty chapter displays a zero score")
GetPVPLifetimeStats=nil;refresh()
assert(not world.remembered:IsShown() and #ns.Pvp.World().rows==0, "missing lifetime count invented history")
assert(SkaldDB.errors==nil, tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES="ok"`,
});

run('war chapters: territory selection, overflowing world/field lists, chapter links and book corners preserve the diary', {
  body: `local pages = #SkaldCharDB.entries
SkaldCharDB.worldPvp = { base = 0, zones = {} }
SkaldCharDB.stats.bgFields = {}
for i = 1, 8 do
  SkaldCharDB.worldPvp.zones[i] = { k = 10 - i, h = i }
  SkaldCharDB.stats.bgFields["n:Field " .. i] = { n = "Field " .. i, w = 10 - i, l = i }
end
local p = CreateFrame("Frame")
local refresh, pager = ns.Pvp.Build(p)
refresh()
assert(p.subs[1]:IsShown() and not p.subs[2]:IsShown() and not p.subs[3]:IsShown(), "initial spread")
assert(not pager.CanPrev() and pager.CanNext(), "initial corners")
local row = p.subs[1].rows[2]
row._OnClick(row)
assert(p.subs[1].place:GetText() == "#2" and row.dot:IsShown(), "territory selection")
assert(p.subs[1].map._tex:find("map_compass", 1, true), "unknown art fallback")
pager.Turn(1)
local chapter, sheet = pager.Current()
assert(chapter == 1 and sheet == 2 and p.subs[1].rows[1].zone.id == 7, "world overflow lost")
assert(p.subs[1].rows[2]:IsShown() and not p.subs[1].rows[3]:IsShown(), "last sheet retained stale zones")
pager.Turn(1)
assert(p.rivalPanel:IsShown() and not p.subs[1]:IsShown(), "blood debts must follow the territories")
pager.Turn(1)
chapter, sheet = pager.Current()
assert(chapter == 2 and sheet == 1 and p.subs[2]:IsShown() and not p.subs[1]:IsShown(), "world to battleground")
pager.Turn(1)
chapter, sheet = pager.Current()
assert(chapter == 2 and sheet == 2, "field overflow lost")
pager.Turn(1)
assert(pager.Current() == 3 and not pager.CanNext() and p.subs[3]:IsShown(), "arena spread")
pager.Turn(1)
assert(pager.Current() == 3, "past last chapter")
pager.Turn(-1)
chapter, sheet = pager.Current()
assert(chapter == 2 and sheet == 2, "back to last field sheet")
p.chapterButtons[1]._OnClick(p.chapterButtons[1])
chapter, sheet = pager.Current()
assert(chapter == 1 and sheet == 1 and not pager.CanPrev(), "chapter link must reset sheet")
SkaldCharDB.worldPvp.zones = {}
refresh()
assert(not p.subs[1].rows[1]:IsShown(), "cleared diary retained territory")
local _, one = pager.Current()
assert(one == 1 and #SkaldCharDB.entries == pages and SkaldCharDB.stats.bgFields["n:Field 8"].w == 2, "navigation changed records")
assert(SkaldDB.errors == nil, tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES = "ok"`,
});

for (const locale of ['enUS', 'ptBR', 'frFR', 'esES', 'esMX', 'deDE']) run('war chapters: localized empty and demo spreads stay read-only in ' + locale, {
  pre: `__locale = "${locale}"`,
  body: `local texts = ns.PVP_CHAPTER_TEXT[ns.LocaleKey()]
assert(texts, "missing chapter locale")
for key in pairs(ns.PVP_CHAPTER_TEXT.enUS) do assert(type(texts[key]) == "string" and texts[key] ~= "", key) end
local entries, fields, world = #SkaldCharDB.entries, SkaldCharDB.stats.bgFields, SkaldCharDB.worldPvp
local p = CreateFrame("Frame")
local refresh, pager = ns.Pvp.Build(p)
for demo = 1, 2 do
  ns.Pvp.demo = demo == 2 or nil
  for i = 1, 3 do
    p.chapterButtons[i]._OnClick(p.chapterButtons[i]); refresh()
    assert(p.subs[i]:IsShown(), "chapter hidden")
  end
  p.chapterButtons[1]._OnClick(p.chapterButtons[1])
  p.subs[1].rivalLink._OnClick(p.subs[1].rivalLink)
  assert(p.rivalPanel:IsShown(), "localized blood debts hidden")
  p.rivalPanel.worldLink._OnClick(p.rivalPanel.worldLink)
  assert(p.subs[1]:IsShown(), "back to territories failed")
end
assert(#SkaldCharDB.entries == entries and SkaldCharDB.stats.bgFields == fields and SkaldCharDB.worldPvp == world, "preview wrote records")
assert(SkaldDB.errors == nil, tostring(SkaldDB.errors and SkaldDB.errors[1]))
RES = "ok"`,
});

run('the PvP tab line of the diary: ten or more lines in each language, none with a number, and it moves on with each match but holds still between them', {
  body: `local bad = {}
for _, loc in ipairs({ "enUS", "ptBR", "frFR", "esES", "esMX", "deDE" }) do
  local ok, UI = pcall(function() return ns.Pvp.TEXTS[loc] end)
  local list = ok and UI and UI.LINES
  if not list or #list < 10 then bad[#bad + 1] = loc .. " pool " .. tostring(list and #list) else
    for i, line in ipairs(list) do if line:find("%d") or line:find("%%") then bad[#bad + 1] = loc .. " " .. i end end
  end
end
SkaldCharDB.stats.first = 1700000000
local a, b, again = ns.Pvp.Line(5), ns.Pvp.Line(6), ns.Pvp.Line(5)
RES = (#bad == 0 and a ~= "" and a == again and a ~= b) and "ok" or ("bad: " .. table.concat(bad, ", ") .. " a=" .. a .. " b=" .. b)`,
});

run('the PvP tab never shows a number the game does not give: the honorable kills come only from the lifetime count of the game, and without it the line is empty', {
  pre: `function GetPVPLifetimeStats() return 1234, 5, 0 end`,
  body: `local with = ns.Pvp.HonorableKills()
GetPVPLifetimeStats = nil
local without = ns.Pvp.HonorableKills()
-- a statistic of the client is not read as honorable kills until its id is confirmed in the game
function GetStatistic(id) return "77" end
local stat = ns.Pvp.HonorableKills()
GetStatistic = nil
RES = (with == 1234 and without == nil and stat == nil) and "ok"
  or ("with=" .. tostring(with) .. " without=" .. tostring(without) .. " stat=" .. tostring(stat))`,
});

run('a backup keeps the battlegrounds by field, key by key', {
  pre: BK_PRE,
  body: `${BK}
SkaldCharDB.stats.bgFields = { ["i:489"] = { w = 2, l = 1, n = "Warsong Gulch" }, ["n:Arathi Basin"] = { w = 0, l = 3 } }
local b = B.Build()
local cand = B.Finish(importAll(b.parts))
local g = cand and cand.state.stats.bgFields
RES = (g and g["i:489"].w == 2 and g["i:489"].l == 1 and g["i:489"].n == "Warsong Gulch" and g["n:Arathi Basin"].l == 3) and "ok" or ("got " .. tostring(g))`,
});

// Seen in the Anniversary client with a Draenei: eight seconds after the login the game still answered with the map of the
// continent (Kalimdor), and that was kept as the birthplace for good ("born in Kalimdor, in Azeroth").
const BIRTH_MAPS = `NOWMAP = 2000
C_Map.GetBestMapForUnit = function() return NOWMAP end
C_Map.GetMapInfo = function(id)
  if id == 2001 then return { name = "Zephras Isle", parentMapID = 2000, mapType = 3 } end
  if id == 2000 then return { name = "The Skyreach", parentMapID = 947, mapType = 2 } end
  if id == 947 then return { name = "Azeroth", parentMapID = 0, mapType = 1 } end
end
function UnitRace() return "Draenei", "Draenei", 11 end
function UnitLevel() return 1 end`;

run('the birthplace is a zone, never a continent: the first answer of the game may be the continent and is not kept, a zone read later is', {
  pre: BIRTH_MAPS,
  body: `local first = SkaldCharDB.birthMap
NOWMAP = 2001
fire("ZONE_CHANGED_NEW_AREA"); runTimers()
RES = (first == nil and SkaldCharDB.birthMap == 2001) and "ok" or ("first=" .. tostring(first) .. " later=" .. tostring(SkaldCharDB.birthMap))`,
});

run('a continent already kept as the birthplace is replaced by the zone at level 1 or 2, and past that the Saga does not tell it', {
  pre: `${BIRTH_MAPS}
${SAVED('{ { t = 1792000000, kind = "quest", arg = "x", q = 1, tier = 1, zone = "Y", idx = 1 } }', 'birthMap = 2000, version = 99, goalsInit = true, goalsVer = 5, goals = {}')}`,
  body: `NOWMAP = 2001
fire("ZONE_CHANGED_NEW_AREA"); runTimers()
local healed = SkaldCharDB.birthMap
function UnitLevel() return 20 end
SkaldCharDB.birthMap = 2000
local text = ""
for _, c in ipairs(ns.BuildSaga()) do text = text .. c.text end
RES = (healed == 2001 and not text:find("Azeroth", 1, true) and not text:find("The Skyreach", 1, true)) and "ok"
  or ("healed=" .. tostring(healed) .. " saga: " .. text:sub(1, 200))`,
});

run('Forever: the Bard leaves out the music of Outland and Eversong (a later time), every piece left has its name, and elsewhere all 33 stay', {
  pre: FOREVER,
  body: `local forever = #ns.Bard.TRACKS
local named, tbc = true, false
for i, t in ipairs(ns.Bard.TRACKS) do
  if t.era == "tbc" then tbc = true end
  if not ns.LOCALES.enUS.BARD_TRACKS[i] then named = false end
end
for i = 1, ns.Bard.Pages() * ns.Bard.PER_PAGE do if ns.Bard.TRACKS[i] and not ns.Bard.TRACKS[i].len then named = false end end
RES = (forever == 27 and not tbc and named and ns.IsForever()) and "ok" or ("tracks=" .. forever .. " tbc=" .. tostring(tbc) .. " named=" .. tostring(named))`,
});

run('Bard playlist by side: the list, next, before, chance and the end of a song keep to the Alliance or the Horde (lands go to both)', {
  body: `GetTime = GetTime or function() return 100 end
local B = ns.Bard
local all = #B.Pool()
B.SetSide("A")
local a = B.Pool()
B.SetSide("H")
local h = B.Pool()
local aOnly, hOnly = 0, 0
for _, i in ipairs(a) do if B.TRACKS[i].side == "H" then aOnly = aOnly + 1 end end
for _, i in ipairs(h) do if B.TRACKS[i].side == "A" then hOnly = hOnly + 1 end end
-- chance: a hundred draws, none from the other side
local stray = 0
for _ = 1, 100 do local r = B.Random(nil); if B.TRACKS[r].side == "A" then stray = stray + 1 end end
-- next from a piece of the other side lands on the Horde's list
SkaldDB.bardShuffle = false
B.playing, B.last = nil, 1   -- Stormwind (Alliance)
local ok = B.Step(1)
local landed = B.playing
-- the list shows only the side
B.SetSide(nil)
local back = #B.Pool()
RES = (all == #B.TRACKS and #a < all and #h < all and aOnly == 0 and hOnly == 0 and stray == 0 and ok
  and B.TRACKS[landed].side ~= "A" and back == all and B.Pages() == math.ceil(all / B.PER_PAGE)) and "ok"
  or ("all=" .. all .. " a=" .. #a .. " h=" .. #h .. " aOnly=" .. aOnly .. " hOnly=" .. hOnly .. " stray=" .. stray .. " landed=" .. tostring(landed))`,
});

run('the Bard repertoire seals choose a side without stopping the music, show the chosen one and go back to page 1', {
  pre: 'GetTime = function() return 100 end\n' + SAVED('{}'),
  body: `local B = ns.Bard
local tab = btn("Bard"); tab._OnClick(tab)
local p
for i = #frames, 1, -1 do if rawget(frames[i], "sideItems") then p = frames[i]; break end end
assert(p and p.sideItems.all and p.sideItems.A and p.sideItems.H, "repertoire seals missing")
B.SetSide(nil); p.Refresh()
assert(p.sideItems.all.active and not p.sideItems.H.active, "all not marked")
B.Play(1)
local playing, stopped = B.playing, MUSIC.stopped
B.page = 2
p.sideItems.H._OnClick(p.sideItems.H)
assert(B.Side() == "H" and B.page == 1, "Horde selection failed")
assert(B.playing == playing and MUSIC.stopped == stopped, "selecting a playlist stopped music")
assert(p.sideItems.H.active and not p.sideItems.all.active and not p.sideItems.A.active, "chosen seal not marked")
p.sideItems.A._OnClick(p.sideItems.A)
assert(B.Side() == "A" and p.sideItems.A.active, "Alliance selection failed")
p.sideItems.all._OnClick(p.sideItems.all)
RES = (B.Side() == nil and p.sideItems.all.active) and "ok" or "All selection failed"`,
});

run('the Bard playback choices persist shuffle without changing the song or repertoire', {
  pre: 'GetTime = function() return 100 end\n' + SAVED('{}'),
  body: `local B = ns.Bard
local tab = btn("Bard"); tab._OnClick(tab)
local p
for i = #frames, 1, -1 do if rawget(frames[i], "orderItems") then p = frames[i]; break end end
assert(p and p.orderItems.sequential and p.orderItems.shuffle, "playback choices missing")
B.SetSide("A"); B.Play(1); p.Refresh()
assert(p.orderItems.sequential.active and not p.orderItems.shuffle.active, "default order not marked")
local playing, stopped = B.playing, MUSIC.stopped
p.orderItems.shuffle._OnClick(p.orderItems.shuffle)
assert(SkaldDB.bardShuffle == true and B.Shuffle(), "shuffle not saved")
assert(p.orderItems.shuffle.active and not p.orderItems.sequential.active, "shuffle not marked")
p.Refresh()
assert(p.orderItems.shuffle.active, "refresh lost shuffle selection")
p.orderItems.sequential._OnClick(p.orderItems.sequential)
assert(SkaldDB.bardShuffle == false and not B.Shuffle(), "sequential not saved")
assert(p.orderItems.sequential.active and not p.orderItems.shuffle.active, "sequential not marked")
for _, loc in ipairs({ "enUS", "ptBR", "frFR", "esES", "esMX", "deDE" }) do
  for _, key in ipairs({ "BARD_REPERTOIRE", "BARD_PLAY_ORDER", "BARD_SEQUENTIAL" }) do
    assert(type(ns.LOCALES[loc][key]) == "string" and ns.LOCALES[loc][key] ~= "", "missing playback label")
  end
end
RES = (B.playing == playing and MUSIC.stopped == stopped and B.Side() == "A") and "ok" or "playback choice changed music or repertoire"`,
});


run('Spanish clients share one complete locale and Saga table; unknown locale keeps the English fallback', {
  body: `assert(ns.LOCALES.esES == ns.LOCALES.esMX, "Spanish prose duplicated")
assert(ns.SagaTexts.esES == ns.SagaTexts.esMX, "Spanish Saga duplicated")
assert(ns.LocaleKey("esMX") == "esES" and ns.LocaleKey("deDE") == "deDE", "locale normalization changed fallback")
assert((ns.LOCALES.xxXX or ns.LOCALES.enUS) == ns.LOCALES.enUS, "unknown locale lost English")
RES = "ok"`,
});

for (const [profile, label, name] of [['', 'Classic/TBC', 'Burg Schattenfang'], [FOREVER, 'Forever', 'Burg Shadowfang']]) {
  run('German ' + label + ': old entries localize instances, professions and pet families without changing saved values', {
    pre: profile + `\n__locale="deDE"; function UnitSex() return 3 end
function UnitClass() return "Jägerin","HUNTER" end
function UnitRace() return "Nachtelfe","NightElf" end`,
    body: `local e={kind="dungeon",iid=33,zone="Shadowfang Keep",arg="Shadowfang Keep",idx=1}
assert(ns.LocaleKey()=="deDE" and ns.LOCALES.deDE~=ns.LOCALES.enUS,"German fallback")
assert(ns.InstanceName(e)=="${name}","wrong client instance name")
assert(ns.InstanceName({zone="Burg Schattenfang"})=="${name}","old German TBC name not recognized")
assert(SkaldAPI.Render(e):find("${name}",1,true),"instance not rendered")
assert(e.zone=="Shadowfang Keep" and e.arg=="Shadowfang Keep" and e.idx==1,"entry rewritten")
for key,name in pairs({alchemy="Alchimie",blacksmithing="Schmiedekunst",enchanting="Verzauberkunst",engineering="Ingenieurskunst",herbalism="Kräuterkunde",leatherworking="Lederverarbeitung",mining="Bergbau",skinning="Kürschnerei",tailoring="Schneiderei",cooking="Kochkunst",firstaid="Erste Hilfe",fishing="Angeln",jewelcrafting="Juwelenschleifen"}) do
  assert(SkaldAPI.ProfessionKey(nil,name)==key,"profession lookup: "..name)
end
local p={kind="skill",pf="herbalism",arg="Herbalism 150",idx=1}
assert(SkaldAPI.Render(p):find("Kräuterkunde 150",1,true),"historical profession label")
assert(p.arg=="Herbalism 150","profession rewritten")
assert(ns.FamilyLabel("Bear")=="Bär" and ns.FamilyLabel("Crab")=="Krebs" and ns.FamilyLabel("Owl")=="Raubvogel","pet family lookup")
assert(ns.Search.Fold("ÄÖÜ äöü ß ẞ")=="aou aou ss ss","German Unicode folding")
local found=false
for _,g in ipairs(ns.Cartographer.Places()) do for _,item in ipairs(g.items) do
  if item.id==33 then assert(item.name=="${name}","Cartographer disagrees"); found=true end
end end
assert(found,"instance missing")
local L=ns.LOCALES.deDE
assert(btn(L.BARD_TAB) and btn(L.SEARCH_TAB) and btn(L.TAB_SETTINGS),"German tabs unavailable")
RES="ok"`,
  });
}

for (const sex of [2,3]) run('German Saga uses localized identity and complete chapters for sex ' + sex, {
  pre: `__locale="deDE"; function UnitSex() return ${sex} end
function UnitClass() return "${sex === 3 ? 'Jägerin' : 'Jäger'}","HUNTER" end
function UnitRace() return "${sex === 3 ? 'Nachtelfe' : 'Nachtelf'}","NightElf" end`,
  body: `SkaldCharDB.entries={{kind="zone",arg="Teldrassil",zone="Teldrassil",t=NOW-86400,idx=1},{kind="level",arg=20,zone="Dunkelküste",t=NOW,idx=1}}
SkaldCharDB.stats.first=NOW-86400
local chapters=ns.BuildSaga(); local text={}; local titles={}
for _,c in ipairs(chapters) do text[#text+1]=c.text; titles[c.title]=true end
local full=table.concat(text," ")
assert(titles["Prolog"] and titles["Der Weg"] and titles["Epilog"],"English Saga fallback")
assert(not full:find("[{}]"),"unresolved Saga variable")
assert(full:find("Stufe",1,true),"German narrative missing")
RES="ok"`,
});

for (const locale of ['esES','esMX']) {
  run('Spanish old entries resolve official instance names and professions without rewriting saved data: '+locale, {
    pre: `__locale="${locale}"; function UnitSex() return 3 end`,
    body: `local L=ns.LOCALES[GetLocale()]
local expected=GetLocale()=="esMX" and "El Salón de Señores Feudales" or "El Salón de los Feudales"
local entry={kind="dungeon",iid=3065,zone="The Hall of Thanes",arg="The Hall of Thanes",idx=1}
assert(ns.InstanceName(entry)==expected,"instance ID not localized")
local rendered=SkaldAPI.Render(entry)
assert(rendered:find(expected,1,true),rendered)
assert(entry.zone=="The Hall of Thanes" and entry.arg=="The Hall of Thanes" and entry.idx==1,"entry rewritten")
assert(ns.InstanceName({zone="El Salón de Señores Feudales"})==expected,"old regional name not recognized")
assert(ns.FamilyLabel("Wolf")=="Lobo" and ns.FamilyLabel("Chauve-souris")=="Murciélago","pet family not localized")
assert(ns.Gendered("{g:un|una} {g:viajero|viajera}")=="una viajera","Spanish gender agreement")
assert(SkaldAPI.ProfessionKey(nil,"Botánica")=="herbalism","Forever profession alias missing")
assert(SkaldAPI.ProfessionKey(nil,"Sastrería")=="tailoring","TBC profession alias missing")
local p={kind="profession",pf="alchemy",arg="Alchimie",idx=1}
assert(SkaldAPI.Render(p):find("Alquimia",1,true),"old profession name not localized")
assert(p.arg=="Alchimie" and p.pf=="alchemy","profession rewritten")
assert(ns.Search.Fold("AÑO, acción, pingüino")=="ano, accion, pinguino","Spanish search folding")
assert(btn(L.BARD_TAB) and btn(L.SEARCH_TAB) and btn(L.TAB_SETTINGS),"Spanish tabs unavailable")
local groups=ns.Cartographer.Places()
local found=false
for _,group in ipairs(groups) do for _,item in ipairs(group.items) do
  if item.id==3065 then assert(item.name==expected,"Cartographer disagrees with diary"); found=true end
end end
assert(found,"instance absent from Cartographer")
RES="ok"`,
  });
  run('Spanish place articles contract only a/de + El and preserve placeholders and other names: '+locale, {
    pre: `__locale="${locale}"`,
    body: `assert(ns.PlaceArticles("Volví a %s.","El Exodar","%s")=="Volví al Exodar.","a + El")
assert(ns.PlaceArticles("Salí de {place}.","El Salón de los Feudales","{place}")=="Salí del Salón de los Feudales.","de + El")
assert(ns.PlaceArticles("Entré en %s.","El Salón de los Feudales","%s")=="Entré en %s.","en must preserve article")
assert(ns.PlaceArticles("Volví a %s.","Orgrimmar","%s")=="Volví a %s.","bare name changed")
RES="ok"`,
  });
}

// Found in the German review: "in Sümpfe des Elends", "von Die Todesminen", "Verwüstete Lande ist ...". German lands named by
// a common noun take article and case from the word before them; every German place line must read right with a plural name.
run('German place articles: case from the preposition, adjectives declined, proper names untouched', {
  pre: `__locale="deDE"`,
  body: `local function say(phrase, name) return (ns.PlaceArticles(phrase, name, "%s"):format(name)) end
local cases = {
  {"Ich starb in %s.", "Brachland", "Ich starb im Brachland."},
  {"Ich starb in %s.", "Sümpfe des Elends", "Ich starb in den Sümpfen des Elends."},
  {"Ich starb in %s.", "Die Todesminen", "Ich starb in den Todesminen."},
  {"Der Wind von %s.", "Scharlachrotes Kloster", "Der Wind vom Scharlachroten Kloster."},
  {"Unser Weg führte nach %s.", "Die Todesminen", "Unser Weg führte in die Todesminen."},
  {"Unser Weg führte nach %s.", "Versunkener Tempel", "Unser Weg führte in den Versunkenen Tempel."},
  {"Unser Weg führte nach %s.", "Westfall", "Unser Weg führte nach Westfall."},
  {"Ich starb in %s.", "Höllenfeuerhalbinsel", "Ich starb auf der Höllenfeuerhalbinsel."},
  {"Über %s regte sich etwas.", "Verwüstete Lande", "Über den Verwüsteten Landen regte sich etwas."},
  {"Wer %s betritt.", "Dämmerwald", "Wer den Dämmerwald betritt."},
  {"%s! Ein Wegweiser.", "Brennende Steppe", "Die Brennende Steppe! Ein Wegweiser."},
  {"Mein Ort: %s.", "Die Todesminen", "Mein Ort: die Todesminen."},
  {"Eine Geschichte namens %s.", "Die Todesminen", "Eine Geschichte namens Todesminen."},
  {"%s: Dort fiel ich.", "Die Todesminen", "Die Todesminen: Dort fiel ich."},
  {"Mein Anfang heißt %s.", "Wald von Elwynn", "Mein Anfang heißt Wald von Elwynn."},
  {"Ich starb in %s.", "Onyxias Hort", "Ich starb in Onyxias Hort."},
  {"Ich starb in %s.", "Burg Schattenfang", "Ich starb in Burg Schattenfang."},
  {"Ich starb in %s.", "Unterstadt", "Ich starb in Unterstadt."},
  {"Ich starb in %s.", "100%-Land", "Ich starb im 100%-Land."},
}
for _, c in ipairs(cases) do
  local got = say(c[1], c[2])
  assert(got == c[3], "German article: " .. c[1] .. " / " .. c[2] .. " -> " .. got)
end
assert(ns.PlaceArticles("Schon damals führte unser Weg nach {place}.", "Todesminen", "{place}") == "Schon damals führte unser Weg in die Todesminen.", "{place} tag")
-- every German line of a place, told with a plural land: no bare name after a preposition, no plural name as the subject of a verb
local preps = { "in", "im", "von", "vom", "über", "vor", "nach", "bei", "aus", "mit", "zu", "auf", "unter", "hinter", "durch", "für", "wie" }
for key, pool in pairs(ns.LOCALES.deDE.phrases) do
  local isPlace = key:find("_zone$") or key:find("_death$") or key:find("_hearth$") or key:find("_dungeon$") or key:find("_start$")
    or key:find("^weather") or key:find("_weather$") or key:find("^memory") or ({ zone = 1, death = 1, hearth = 1, home = 1, dungeon = 1, revive = 1, reviveHealer = 1 })[key]
  if isPlace then
    for _, line in ipairs(pool) do
      local got = say(line, "Sümpfe des Elends")
      for _, p in ipairs(preps) do
        assert(not got:find(" " .. p .. " Sümpfe", 1, true) and not got:find("^" .. p:gsub("^%l", string.upper) .. " Sümpfe"), "bare name after a preposition in " .. key .. ": " .. got)
      end
      assert(not got:find("Sümpfe des Elends %l") or got:find("[%a] die Sümpfe des Elends %l"), "plural land as a singular subject in " .. key .. ": " .. got)
    end
  end
end
-- the same through the page renderer: a fall, a dungeon and a reunion ({place})
for i = 1, #ns.LOCALES.deDE.phrases.death do
  local text = SkaldAPI.Render({ kind = "death", arg = "Sümpfe des Elends", zone = "Sümpfe des Elends", idx = i })
  assert(text:find("Sümpfe", 1, true) and not text:find(" in Sümpfe", 1, true) and not text:find(" von Sümpfe", 1, true), "death page: " .. text)
end
for i = 1, #ns.LOCALES.deDE.phrases.reunion do
  local text = SkaldAPI.Render({ kind = "reunion", arg = "Thalia", pn = "Die Todesminen", idx = i })
  for _, p in ipairs({ " in ", " nach ", " von ", " bei ", " seit ", " und " }) do
    assert(not text:find(p .. "Die Todesminen", 1, true), "reunion page: " .. text)
  end
end
RES="ok"`,
});

// Found with LanguageTool: names of the client the article tables did not know, or knew wrongly.
for (const [locale, cases] of [
  ['ptBR', [['Caí em %s.', 'Sertões', 'Caí nos Sertões.'], ['Caí em %s.', 'Ermos', 'Caí nos Ermos.'], ['Caí em %s.', 'O Cárcere', 'Caí no Cárcere.'],
    ['%s me esperava.', 'O Cárcere', 'O Cárcere me esperava.'], ['Voltei a %s.', 'Mata Terokkar', 'Voltei à Mata Terokkar.']]],
  ['frFR', [['Je suis tombé dans %s.', 'Bois de la Pénombre', 'Je suis tombé dans le Bois de la Pénombre.'],
    ['Je suis tombé à %s.', 'Bois de la Pénombre', 'Je suis tombé au Bois de la Pénombre.'], ['Je suis arrivé à %s.', 'Ile de Brume-azur', "Je suis arrivé à l'Ile de Brume-azur."],
    ['La chute de %s.', 'Edwin VanCleef', "La chute d'Edwin VanCleef."], ['Je savais que %s tomberait.', 'Onyxia', "Je savais qu'Onyxia tomberait."]]],
  ['enUS', [['I fell in %s.', 'The Barrens', 'I fell in the Barrens.'], ['%s took me.', 'The Barrens', 'The Barrens took me.'],
    ['My place: %s.', 'The Deadmines', 'My place: the Deadmines.']]],
]) run('place articles of the client names in ' + locale, {
  pre: `__locale="${locale}"`,
  body: `for _, c in ipairs({ ${cases.map(c => '{' + c.map(x => JSON.stringify(x)).join(',') + '}').join(',')} }) do
  local got = (ns.PlaceArticles(c[1], c[2], "%s"):format(c[2]))
  assert(got == c[3], c[1] .. " / " .. c[2] .. " -> " .. got)
end
${locale === 'frFR' ? `local e = SkaldAPI.Render({ kind = "reunion", arg = "Thalia", pn = "Les Mortemines", idx = 1 })
assert(not e:find(" Les Mortemines", 1, true), "French {place} left bare: " .. e)` : ''}
RES="ok"`,
});

// Found with LanguageTool: a land as the subject of a verb broke with a plural name ("Os Sertões me levou",
// "Les Tarides m'a achevé"); in Portuguese and French a place line names the land as a label, never as the subject.
for (const locale of ['ptBR', 'frFR']) run('no land as the subject of a verb in the ' + locale + ' place lines', {
  pre: `__locale="${locale}"`,
  body: `for key, pool in pairs(ns.LOCALES["${locale}"].phrases) do
  local isPlace = key:find("_zone$") or key:find("_death$") or key:find("_hearth$") or key:find("_dungeon$") or key:find("_start$")
    or key:find("^weather") or key:find("_weather$") or key:find("^memory") or key:find("^bg")
    or ({ zone = 1, death = 1, hearth = 1, home = 1, dungeon = 1, revive = 1, reviveHealer = 1 })[key]
  if isPlace then
    for _, line in ipairs(pool) do
      assert(not line:find("^%%s %l") and not line:find("[%.!?] %%s %l"), "land as a subject in " .. key .. ": " .. line)
    end
  end
end
RES="ok"`,
});

run('an unknown client locale builds the book and its auxiliary tabs in English', {
  pre: '__locale="xxXX"',
  body: `assert(btn(ns.LOCALES.enUS.TAB_SETTINGS),"English settings fallback missing")
assert(btn("Charts") and btn("Deeds") and btn("Saga"),"auxiliary fallback missing")
assert(SkaldAPI.Render({kind="zone",arg="Elsewhere",idx=1}):find("Elsewhere",1,true),"English renderer failed")
RES="ok"`,
});

// Comms.lua over a fake bus: two Skalds (Alice and Bob) in one state. The bus echoes to the sender on every channel but a whisper
// (the game does the same), and a test can lose, repeat or reorder what is in flight, or script what the game answers.
const BUS = `local clock = 0
local function now() return clock end
local bus = { nodes = {}, flight = {}, sent = {}, answer = nil }
local function deliver(from, prefix, text, channel, target)
  if bus.answer then local a = bus.answer(from, text, channel, target, #bus.sent); if a ~= "go" then return a end end
  bus.sent[#bus.sent + 1] = text
  for name, node in pairs(bus.nodes) do
    local gets = (channel == "WHISPER") and (name == target) or (channel ~= "WHISPER")
    if gets then bus.flight[#bus.flight + 1] = { to = node, from = from, prefix = prefix, text = text, channel = channel } end
  end
  return 0
end
local function Node(name, extra)
  local n = { name = name, got = {} }
  local o = { prefix = "SKALD1", now = now, me = name,
    send = function(prefix, text, channel, target) return deliver(n, prefix, text, channel, target) end,
    onMessage = function(kind, value, sender, channel, id) n.got[#n.got + 1] = { kind = kind, value = value, sender = sender, channel = channel, id = id } end }
  for k, v in pairs(extra or {}) do o[k] = v end
  n.comms = ns.Comms.New(o)
  bus.nodes[name] = n
  return n
end
-- send everything due, moving the clock a little each turn
local function drain(node, turns)
  for _ = 1, turns or 60 do clock = clock + 0.3; node.comms:Pump() end
end
-- hand what is in flight to the receivers: "plain", "twice" or "reverse"
local function flush(mode)
  local f = bus.flight; bus.flight = {}
  if mode == "reverse" then local r = {}; for i = #f, 1, -1 do r[#r + 1] = f[i] end; f = r end
  for _, m in ipairs(f) do
    m.to.comms:Hear(m.prefix, m.text, m.channel, m.from.name)
    if mode == "twice" then m.to.comms:Hear(m.prefix, m.text, m.channel, m.from.name) end
  end
end
local function same(a, b)
  if type(a) ~= type(b) then return false end
  if type(a) ~= "table" then return a == b end
  for k, v in pairs(a) do if not same(v, b[k]) then return false end end
  for k in pairs(b) do if a[k] == nil then return false end end
  return true
end
local function story()
  local list = {}
  for i = 1, 14 do list[i] = { n = i, text = "Chapter " .. i .. ": the road to Dun Morogh and back again", ok = (i % 2 == 0) } end
  return { title = "The Deadmines", day = 4, list = list }
end`;

run('Comms over a fake bus: a message of several chunks arrives once, equal, every chunk fits the limit, and our own echo is ignored', {
  body: `${BUS}
local alice, bob = Node("Alice"), Node("Bob")
local v = story()
local id, why = alice.comms:Send("chron", v, "GUILD")
assert(id, "not queued: " .. tostring(why))
assert(alice.comms:Waiting() == 1 and #bus.sent == 0, "something was sent before the pump")
drain(alice); flush("plain")
local biggest = 0
for _, t in ipairs(bus.sent) do biggest = math.max(biggest, #t + #"SKALD1") end
assert(#bus.sent >= 3, "expected several chunks, got " .. #bus.sent)
assert(biggest <= 255, "a chunk of " .. biggest .. " bytes")
assert(#bob.got == 1 and bob.got[1].kind == "chron" and bob.got[1].sender == "Alice" and bob.got[1].channel == "GUILD", "bob did not get it once")
assert(same(bob.got[1].value, v), "the message changed on the way")
assert(#alice.got == 0 and alice.comms.stats.self == #bus.sent, "the echo was not ignored")
RES = "ok"`,
});

run('Comms: chunks that come twice or in the wrong order still make one message; a lost chunk makes none and the half message is forgotten', {
  body: `${BUS}
local alice, bob = Node("Alice"), Node("Bob")
alice.comms:Send("chron", story(), "GUILD"); drain(alice); flush("reverse")
assert(#bob.got == 1, "reverse: " .. #bob.got)
alice.comms:Send("chron", story(), "GUILD"); drain(alice); flush("twice")
assert(#bob.got == 2, "twice: " .. #bob.got)
-- one chunk lost
alice.comms:Send("chron", story(), "GUILD"); drain(alice)
local lost = 0
for i = #bus.flight, 1, -1 do local m = bus.flight[i]; if m.to == bob and lost == 0 then table.remove(bus.flight, i); lost = 1 end end
flush("plain")
assert(#bob.got == 2, "a message with a hole was delivered")
assert(bob.comms.partialCount == 1, "the half message is not kept")
clock = clock + 400; bob.comms:Expire(clock)
assert(bob.comms.partialCount == 0 and bob.comms.stats.expired == 1, "the half message was not forgotten")
RES = "ok"`,
});

run('Comms: a lock (code 11) mid-message holds it and nothing is lost; after a short hold it goes on, after a long one it begins again, and the receiver gets one message either way', {
  body: `${BUS}
local alice, bob = Node("Alice"), Node("Bob")
local locked = true
bus.answer = function(from, text, channel, target, sentSoFar) if locked and sentSoFar >= 2 then return 11 end return "go" end
local v = story()
alice.comms:Send("chron", v, "GUILD"); drain(alice, 20); flush("plain")
local before = #bus.sent
assert(before == 2 and alice.comms:Held() and alice.comms:Waiting() == 1, "not held after two chunks: " .. before)
assert(#bob.got == 0, "delivered half")
drain(alice, 20)   -- six seconds more, still locked, still inside the retry gap
assert(#bus.sent == 2, "sent while locked")
locked = false
alice.comms:Resume(); drain(alice); flush("plain")
assert(#bob.got == 1 and same(bob.got[1].value, v) and alice.comms:Waiting() == 0 and not alice.comms:Held(), "short hold did not finish")
-- a long hold: the message begins again, the receiver has forgotten the first chunks, and there is still one message
locked = true
bus.sent = {}
alice.comms:Send("chron", v, "GUILD"); drain(alice, 20); flush("plain")
clock = clock + 120; bob.comms:Expire(clock)
locked = false
alice.comms:Resume(); drain(alice); flush("plain")
assert(#bob.got == 2 and same(bob.got[2].value, v) and alice.comms:Waiting() == 0, "long hold: " .. #bob.got)
RES = "ok"`,
});

run('Comms: throttled answers wait and try again (with a limit), a hard no drops that message and lets the next go, a player offline drops it, nothing and true count as accepted, false is retried a few times', {
  body: `${BUS}
local alice, bob = Node("Alice"), Node("Bob")
local small = { a = 1 }
-- throttled twice (3 then 8), then accepted
local tries = 0
bus.answer = function() tries = tries + 1; if tries == 1 then return 3 elseif tries == 2 then return 8 end return "go" end
alice.comms:Send("chron", small, "GUILD")
alice.comms:Pump(); clock = clock + 0.3
assert(alice.comms:Waiting() == 1 and alice.comms.stats.throttled == 1, "first throttle")
drain(alice, 30); flush("plain")
assert(#bob.got == 1 and alice.comms.stats.throttled == 2 and alice.comms:Waiting() == 0, "after throttles")
-- a hard no, then a good one behind it
bus.answer = function(from, text, channel) if channel == "GUILD" then return 10 end return "go" end
local dropped = {}
alice.comms.onDrop = function(kind, id, why) dropped[#dropped + 1] = why end
alice.comms:Send("chron", small, "GUILD"); alice.comms:Send("chron", small, "PARTY")
drain(alice, 30); flush("plain")
assert(dropped[1] == "not in a guild" and #bob.got == 2 and alice.comms:Waiting() == 0, "hard no: " .. tostring(dropped[1]) .. " got " .. #bob.got)
-- offline target
bus.answer = function() return 12 end
alice.comms:Send("chron", small, "WHISPER", "Bob"); drain(alice, 10)
assert(dropped[2] == "target offline" and alice.comms:Waiting() == 0, "offline")
-- the old client answers nothing (accepted); a boolean false is an error with a few tries
bus.answer = function() return nil end
alice.comms:Send("chron", small, "PARTY"); drain(alice, 10)
assert(alice.comms:Waiting() == 0 and alice.comms.stats.sent >= 1, "nothing answered counts as accepted")
bus.answer = function() return false end
alice.comms:Send("chron", small, "PARTY"); drain(alice, 60)
assert(alice.comms:Waiting() == 0 and dropped[3] == "error 9", "false: " .. tostring(dropped[3]))
-- the queue has a ceiling
bus.answer = function() return 11 end
local queued = 0
for _ = 1, 60 do if alice.comms:Send("chron", small, "GUILD") then queued = queued + 1 end end
assert(queued == ns.Comms.QUEUE_MAX, "queue ceiling " .. queued)
RES = "ok"`,
});

run('Comms validates what it hears: wrong prefix, shape, version, counts, kind, checksum, payload, too many half messages from one sender, a secret sender, the same name with or without a realm', {
  body: `${BUS}
local bob = Node("Bob", { kinds = { chron = true } })
local c = bob.comms
assert(c:Hear("OTHER", "1:chron:1:1:1:5:n1;", "GUILD", "Eve") == "ignored")
assert(c:Hear("SKALD1", 42, "GUILD", "Eve"):find("^bad"), "a non-string")
assert(c:Hear("SKALD1", "garbage", "GUILD", "Eve"):find("bad: header"))
assert(c:Hear("SKALD1", "2:chron:1:1:1:5:n1;", "GUILD", "Eve"):find("bad: version"))
assert(c:Hear("SKALD1", "1:chron:1:1:99:5:n1;", "GUILD", "Eve"):find("bad: count"))
assert(c:Hear("SKALD1", "1:chron:1:0:1:5:n1;", "GUILD", "Eve"):find("bad: count"))
assert(c:Hear("SKALD1", "1:other:1:1:1:5:n1;", "GUILD", "Eve"):find("bad: kind"))
assert(c:Hear("SKALD1", "1:chron:1:1:1:5:n1;", "GUILD", "Eve"):find("bad: checksum"), "a wrong checksum")
-- a payload that is not a table (the right checksum of "n5;")
local sum = ns.Backup.Checksum("n5;")
assert(c:Hear("SKALD1", "1:chron:2:1:1:" .. string.format("%.0f", sum) .. ":n5;", "GUILD", "Eve") == "bad: payload", "payload not a table")
-- a text that is not our format at all, with the right checksum
local junk = "load(\\"os.exit()\\")"
local jsum = ns.Backup.Checksum(junk)
assert(c:Hear("SKALD1", "1:chron:3:1:1:" .. string.format("%.0f", jsum) .. ":" .. junk, "GUILD", "Eve") == "bad: payload", "junk was accepted")
-- the first chunk of four messages from one sender: the fourth is refused
for id = 10, 12 do assert(c:Hear("SKALD1", "1:chron:" .. id .. ":1:2:5:xx", "GUILD", "Mallory") == "partial") end
assert(c:Hear("SKALD1", "1:chron:13:1:2:5:xx", "GUILD", "Mallory") == "bad: busy", "no ceiling on half messages")
assert(c.partialBy.Mallory == 3)
-- a chunk that disagrees with the first of its message
assert(c:Hear("SKALD1", "1:chron:10:2:3:5:xx", "GUILD", "Mallory") == "bad: mismatch")
-- names
assert(ns.Comms.SameName("Bob-Realm", "Bob") and ns.Comms.SameName("Bob", "bob-Realm") and ns.Comms.SameName("Bob-A", "bob-a"))
assert(not ns.Comms.SameName("Bob-A", "Bob-B") and not ns.Comms.SameName("Bobby", "Bob"))
-- the shape the Forever client's sender was seen in: a space where the hyphen is, and realms with a space or a mark in them
assert(ns.Comms.SameName("Bob Realm", "Bob-Realm") and ns.Comms.SameName("Bob Area 52", "Bob-Area52") and ns.Comms.SameName("Bob Azjol-Nerub", "Bob-AzjolNerub"))
assert(not ns.Comms.SameName("Bob Area 52", "Bob-Other") and not ns.Comms.SameName("Bobby Realm", "Bob-Realm"))
local mine = Node("Alice-Realm")
local chunkOf
alice = Node("Zed-Elsewhere"); alice.comms:Send("chron", { a = 1 }, "GUILD"); drain(alice); chunkOf = bus.sent[#bus.sent]
assert(mine.comms:Hear("SKALD1", chunkOf, "GUILD", "Alice Realm") ~= "ok" and mine.comms:Hear("SKALD1", chunkOf, "GUILD", "Alice Realm") == "self", "own echo with a space was taken for a stranger")
assert(mine.comms:Hear("SKALD1", chunkOf, "GUILD", "Zed Elsewhere") == "ok", "a stranger with a space was not heard")
RES = "ok"`,
});

run('Comms in the Forever client: a secret sender is refused, the callback that fails does not break the hearing, and a message goes through the fake bus with the withholding-safe filter', {
  pre: FOREVER,
  body: `${BUS}
FOREVER_SECRET["Eve"] = true
local safe = function(v) if issecretvalue(v) then return nil end return v end
local alice, bob = Node("Alice", { safe = safe }), Node("Bob", { safe = safe, onMessage = function() error("boom") end })
alice.comms:Send("chron", story(), "GUILD"); drain(alice); flush("plain")
assert(bob.comms.stats.delivered == 1, "the callback that fails stopped the hearing")
assert(bob.comms:Hear("SKALD1", "1:chron:9:1:1:5:n1;", "GUILD", "Eve"):find("bad: shape"), "a secret sender was accepted")
RES = "ok"`,
});

run('Comms is inert: loading it sends nothing, the book does not listen through it until something is set, and once set the one entry point (CHAT_MSG_ADDON) feeds it while the passive log still records', {
  pre: `SENT_COUNT = 0
SkaldDB.chronicleNet = false   -- sharing is on by default; this test is about Comms alone
function SendAddonMessage() SENT_COUNT = SENT_COUNT + 1 end
C_ChatInfo = { SendAddonMessage = SendAddonMessage, RegisterAddonMessagePrefix = function() return true end, IsAddonMessagePrefixRegistered = function() return true end }`,
  body: `${BUS}
assert(ns.Comms and ns.Comms.New and ns.CommsLive == nil, "not inert at load")
assert(SENT_COUNT == 0, "loading sent something")
local alice, bob = Node("Alice"), Node("Bob")
alice.comms:Send("chron", { a = 1 }, "GUILD"); drain(alice)
local chunk = bus.sent[1]
fire("CHAT_MSG_ADDON", "SKALD1", chunk, "GUILD", "Alice-Realm")
assert(#bob.got == 0 and bob.comms.stats.heard == 0, "heard without being set")
ns.CommsLive = bob.comms
fire("CHAT_MSG_ADDON", "SKALD1", chunk, "GUILD", "Alice-Realm")
assert(#bob.got == 1 and bob.got[1].value.a == 1, "the entry point did not feed it")
assert(SkaldDB.commsLog and #SkaldDB.commsLog == 2, "the passive log stopped")
RES = "ok"`,
});

// G2 is a local UI experiment: after the normal login no command or control may touch the bus or the diary.
const CHRONICLE_DEMO_GUARD = `local sends = 0
local function forbiddenNetwork()
  sends = sends + 1
  error("the local chronicle demo attempted network communication")
end
SendAddonMessage = forbiddenNetwork
RegisterAddonMessagePrefix = forbiddenNetwork
C_ChatInfo = { SendAddonMessage = forbiddenNetwork, RegisterAddonMessagePrefix = forbiddenNetwork }
ns.Comms = setmetatable({}, { __index = function(_, key) error("the demo accessed Comms." .. tostring(key)) end })
local function savedState()
  local prefs = {}
  for key, value in pairs(SkaldDB) do if key ~= "chronicleTab" then prefs[key] = value end end
  return ns.Backup.Serialize({ prefs = prefs, diary = SkaldCharDB, atlas = SkaldAtlasDB })
end
local before = savedState()
local function unchanged()
  assert(sends == 0, "an addon message or prefix registration was attempted")
  assert(savedState() == before, "the demo changed saved data outside chronicleTab")
end`;

run('Chronicle G2: a fresh sample joins two authors and three distinct bosses without summing victories or writing saved data', {
  body: `${CHRONICLE_DEMO_GUARD}
local G = ns.ChronicleTab
local sample = G.Sample()
assert(type(sample) == "table" and type(sample.store) == "table", "demo store missing")
local chapters = ns.Chronicle.Chapters(sample.store)
assert(#chapters == 1 and chapters[1].count == 2, "the same expedition was not joined")
local ch = sample.chapter
assert(ch.iid == 36 and #ch.bosses == 3 and #ch.authors == 2 and #ch.notes == 2, "chapter facts or authors missing")
assert(ch.notes[1].by ~= ch.notes[2].by, "the two notes lost their different authors")
local ids = {}
for _, boss in ipairs(ch.bosses) do
  assert(not ids[boss.enc], "a boss was counted twice")
  ids[boss.enc] = true
  if boss.enc == 900002 then assert(boss.tries == 2, "the shared boss summed both authors' tries") end
end
assert(ids[900001] and ids[900002] and ids[900003], "union did not retain all bosses")
assert(#sample.own.bosses == 2, "the preview contains other authors' victories")
local again = G.Sample()
assert(again.store ~= sample.store and again.chapter ~= sample.chapter, "demo sample reused a persistent store")
assert(ns.Backup.Serialize(again.chapter) == ns.Backup.Serialize(ch), "the same demo facts produced a different chapter")
unchanged()
RES = "ok"`,
});

run('Chronicle G2: commands, preview actions and opt-out are local; only the tab switch is saved', {
  body: `${CHRONICLE_DEMO_GUARD}
local G, UI = ns.ChronicleTab, ns.LOCALES.enUS.CHRONICLE
assert(btn(UI.TAB) == nil, "chronicle tab appeared without the demo command")
SlashCmdList.SKALD("chronicle demo")
local tab, panel = btn(UI.TAB), G.panel
assert(tab and tab:IsShown() and panel, "demo command did not create the tab")
assert(SkaldDB.chronicleTab == true, "tab switch not saved")
assert(#panel.memories == 2, "signed memories missing")
local box = panel.noteBox
assert(panel.notePlaceholder:IsShown(), "empty note field lost its writing prompt")
local changed = rawget(box, "_OnTextChanged")
box:SetText("Guardei ")
if changed then changed(box, true) end
assert(box:GetText() == "Guardei ", "live cleaning prevents a space between words")
assert(not panel.notePlaceholder:IsShown(), "writing prompt overlaps the typed note")
local raw = "|cffff0000Tinta|r " .. string.char(10, 9) .. string.rep("ã", 300)
box:SetText(raw)
if changed then changed(box, true) end
box._OnEditFocusLost(box)
local expected = ns.Chronicle.CleanText(raw, ns.Chronicle.MAX_NOTE) or ""
assert(G.state.note == expected and box:GetText() == expected, "preview did not use Chronicle.CleanText")
assert(#G.state.note <= ns.Chronicle.MAX_NOTE and not G.state.note:find("|", 1, true) and not G.state.note:find("[%c]"), "unsafe or oversized note")
local last = G.state.note:byte(-1)
if last and last >= 128 then assert(last <= 191, "note ends with an incomplete UTF-8 leading byte") end
local states = { share = "queued", private = "private", dismiss = "dismissed" }
for _, key in ipairs({ "share", "private", "dismiss" }) do
  local action = assert(panel.actions[key], "missing action " .. key)
  action._OnClick(action)
  assert(G.state.status == states[key], "wrong demo state after " .. key)
  assert(panel.feedback:GetText() == UI.NOT_SENT, "action did not say that nothing was sent")
  unchanged()
end
panel.optOut._OnClick(panel.optOut)
assert(G.state.suppressSuggestions == true, "suggestion checkbox did not change the local state")
unchanged()
SlashCmdList.SKALD("chronicle off")
assert(SkaldDB.chronicleTab == false and not tab:IsShown(), "off did not hide the tab")
unchanged()
assert(not SkaldDB.errors or #SkaldDB.errors == 0, "demo logged a runtime error")
RES = "ok"`,
});

run('Chronicle G2: a saved demo switch does not open or populate the tab without an explicit command in this session', {
  pre: 'SkaldDB = { chronicleTab = true }',
  body: `local G, UI = ns.ChronicleTab, ns.LOCALES.enUS.CHRONICLE
assert(btn(UI.TAB) == nil and not G.demo, "saved switch opened the local demo on login")
assert(rawget(G, "state") == nil, "demo state was created outside the explicit command")
SlashCmdList.SKALD("chronicle demo")
assert(btn(UI.TAB) and btn(UI.TAB):IsShown(), "explicit command failed with a saved switch")
RES = "ok"`,
});

for (const loc of ['enUS', 'ptBR', 'frFR', 'esES', 'esMX', 'deDE']) run('Chronicle G2: localized controls and empty art fallback in ' + loc, {
  pre: `__locale = "${loc}"
GetAddOnMetadata = function() return nil end
C_AddOns = { GetAddOnMetadata = GetAddOnMetadata }`,
  body: `local UI = ns.LOCALES["${loc}"].CHRONICLE
for _, key in ipairs({ "TAB", "TITLE", "PREVIEW", "CHAPTER_TITLE", "CHAPTER_HEADING", "TITLE_LABEL", "INSTANCE", "SHARE", "PRIVATE", "DISMISS", "NOTE_LABEL", "NOTE_PLACEHOLDER", "SUGGESTIONS_OFF", "NOT_SENT" }) do
  assert(type(UI[key]) == "string" and UI[key] ~= "", "missing localized chronicle label " .. key)
end
assert(ns.LOCALES.esMX.CHRONICLE == ns.LOCALES.esES.CHRONICLE, "Spanish alias lost")
SlashCmdList.SKALD("chronicle demo")
local p = ns.ChronicleTab.panel
assert(btn(UI.TAB) and p and #p.memories == 2, "localized demo not built")
assert(type(p.crest.frame) == "table" and rawget(p.crest.frame, "_backdropBorderColor"), "missing empty book-style frame")
assert(not p.crest.texture:IsShown(), "missing crest was replaced by a visible bitmap")
p.actions.share._OnClick(p.actions.share)
assert(p.feedback:GetText() == UI.NOT_SENT, "demo action not localized")
assert(not SkaldDB.errors or #SkaldDB.errors == 0, "localized demo logged an error")
RES = "ok"`,
});

run('Chronicle G2: the crest aligns with the map border, clears the title and keeps the chapter above the page foot', {
  body: `SlashCmdList.SKALD("chronicle demo")
local G, UI = ns.ChronicleTab, ns.LOCALES.enUS.CHRONICLE
local function text(value)
  for _, fs in ipairs(FONTS) do if fs:GetText() == value then return fs end end
  error("missing chapter text: " .. value)
end
local function bounds(widget)
  local p = assert(rawget(widget, "_pt"), "missing chapter placement")
  assert(p[1] == "TOPLEFT" and type(p[2]) == "number" and type(p[3]) == "number", "unsupported chapter placement")
  return { left = p[2], right = p[2] + widget:GetWidth(), top = -p[3], bottom = -p[3] + widget:GetHeight() }
end
local crest = bounds(G.panel.crest.frame)
local map
for _, texture in ipairs(TEXTURES) do
  local file = rawget(texture, "_tex")
  if type(file) == "string" and file:match("map_deadmines$") then map = texture; break end
end
local mapPoint = assert(map and rawget(map, "_pt"), "missing chapter map")
assert(mapPoint[1] == "TOP" and mapPoint[3] == "TOPLEFT", "unsupported map placement")
local mapBottom = -mapPoint[5] + map:GetHeight()
-- the crest sits below the drawing (seen 2026-12-05: it covered the foot of Dalaran), on the frame's lower rule
assert(crest.top >= mapBottom, "crest covers the foot of the map")
local frame
for _, texture in ipairs(TEXTURES) do
  local file = rawget(texture, "_tex")
  local point = rawget(texture, "_pt")
  if type(file) == "string" and file:match("map_thumb_frame$") and point and point[2] == map then frame = texture; break end
end
local framePoint = assert(frame and rawget(frame, "_pt"), "missing map frame on the chapter map")
assert(framePoint[1] == "TOP" and framePoint[3] == "TOP", "unsupported frame placement")
local frameRule = -mapPoint[5] - framePoint[5] + G.MAP_FRAME_EDGE * frame:GetHeight()
assert(math.abs((crest.top + crest.bottom) / 2 - frameRule) <= 1, "crest is off the frame's lower rule")
assert(math.abs((crest.left + crest.right) / 2 - mapPoint[4]) <= 1, "crest is off the map centre line")
local title = bounds(text(UI.INSTANCE))
assert(crest.bottom + 6 <= title.top or crest.right + 6 <= title.left or title.right + 6 <= crest.left,
  "chapter crest overlaps the title")
local meta = bounds(text(date(UI.DATE_FORMAT, G.T0) .. " · " .. UI.INSTANCE))
local summary = bounds(text(string.format(UI.SYNTHESIS, 2, 3)))
assert(title.bottom <= meta.top and meta.bottom < summary.top, "chapter text blocks overlap")
assert(summary.bottom <= 440, "chapter summary runs below the page content")
RES = "ok"`,
});

run('Chronicle G2: declared package art is shown and state icons use only the first three cells', {
  pre: `GetAddOnMetadata = function(_, key)
  if key == "X-Skald-Chronicle-Art" then return "crest,divider,quill,state" end
end
C_AddOns = { GetAddOnMetadata = GetAddOnMetadata }`,
  body: `${CHRONICLE_DEMO_GUARD}
SlashCmdList.SKALD("chronicle demo")
local G, p = ns.ChronicleTab, ns.ChronicleTab.panel
assert(p.crest.texture:IsShown() and p.crest.texture._tex:match("guild_crest$"), "declared crest not shown")
local own, received
for _, memory in ipairs(p.memories) do
  assert(not memory.seal.frame:IsShown() and not memory.icon.frame:IsShown(), "a citation kept a repeated seal or state icon")
  assert(memory.line:IsShown(), "citation ink rule missing")
  if memory.author:GetText() == "— " .. G.AUTHORS[1] then own = memory else received = memory end
end
assert(own and received, "author states not distinguishable")
local coords, divider = {}, false
for _, texture in ipairs(TEXTURES) do
  local file = rawget(texture,"_tex")
  if type(file)=="string" and file:match("guild_divider$") and texture:IsShown() then divider=true end
  if type(file)=="string" and file:match("guild_state$") then
    texture.SetTexCoord=function(self,left,right,top,bottom) coords[self]={left,right,top,bottom} end
  end
end
assert(divider, "declared divider not shown")
local function cell(texture,left,right)
  local uv=coords[texture]
  assert(uv and uv[1]==left and uv[2]==right and uv[3]==0 and uv[4]==1, "wrong state-strip cell")
  assert(uv[1] < .75 and uv[2] <= .75, "reserved fourth cell was used")
end
G.Refresh()
cell(own.icon.texture,0,.25)
cell(received.icon.texture,.5,.75)
p.actions.share._OnClick(p.actions.share)
cell(own.icon.texture,.25,.5)
cell(received.icon.texture,.5,.75)
p.actions.private._OnClick(p.actions.private)
cell(own.icon.texture,0,.25)
p.actions.dismiss._OnClick(p.actions.dismiss)
assert(not own.icon.frame:IsShown(), "dismissed preview kept a state icon visible")
assert(not received.icon.frame:IsShown() and received.note:GetText() ~= "", "received citation was replaced by a state icon or lost")
C_AddOns=nil
assert(G.ArtAvailable("crest") and not G.ArtAvailable("missing"), "legacy metadata fallback ignored the art manifest")
G.Refresh()
assert(p.crest.texture:IsShown(), "legacy metadata path hid the declared crest")
unchanged()
RES="ok"`,
});

run('Chronicle G2: dark mode updates the preview without losing the note or local decision and restores light colours', {
  body: `SlashCmdList.SKALD("chronicle demo")
local G, p = ns.ChronicleTab, ns.ChronicleTab.panel
p.noteBox:SetText("Guardei esta lembrança.")
p.actions.private._OnClick(p.actions.private)
local note, status = G.state.note, G.state.status
local original = { p.status:GetTextColor() }
local background = p.noteFrame._backdropColor
ns.SetDarkMode(true)
local r,g,b = p.status:GetTextColor()
assert(r > original[1] and g > original[2], "preview lettering stayed dark")
assert(p.noteFrame._backdropColor[1] < background[1], "note box retained the light background")
assert(G.state.note == note and G.state.status == status, "theme reset local preview state")
ns.SetDarkMode(false)
r,g,b = p.status:GetTextColor()
assert(r == original[1] and g == original[2] and b == original[3], "light lettering not restored")
assert(p.noteFrame._backdropColor[1] == background[1], "light note box not restored")
assert(G.state.note == note and G.state.status == status, "return to light reset the note or decision")
RES = "ok"`,
});

run('Chronicle G2: the dense tab column puts the chronicle between PvP and Saga and keeps every visible tab above the foot', {
  body: `SlashCmdList.SKALD("pvp demo")
SlashCmdList.SKALD("chronicle demo")
local guild = assert(btn(ns.LOCALES.enUS.CHRONICLE.TAB))
local pvp, saga = assert(btn("PvP")), assert(btn("Saga"))
assert(pvp.top > guild.top and guild.top > saga.top, "chronicle tab rank is not 4.4")
local shown, positions = 0, {}
for _, f in ipairs(frames) do
  local top, label = rawget(f,"top"), rawget(f,"text")
  if type(top)=="number" and label and f:IsShown() then
    shown = shown + 1
    assert(not positions[top], "visible tabs share a vertical position")
    positions[top] = true
    assert(-top + f:GetHeight() <= 524, "tab ran beyond the book footer")
  end
end
assert(shown >= 11, "dense tab fixture did not include enough tabs")
SlashCmdList.SKALD("chronicle off")
assert(not guild:IsShown() and pvp:IsShown() and saga:IsShown(), "hiding chronicle hid another tab")
RES = "ok"`,
});

// Chronicle.lua: contributions of one adventure from two players over the fake bus.
const CHRON = `${BUS}
local C = ns.Chronicle
local T = 1790000000
local function boss(enc, t, tries) return { kind = "boss", arg = "x", enc = enc, iid = 36, t = t, tries = tries } end
local function chaptersOf(store) return C.Chapters(store) end
local function chronNode(name, extra)
  local n
  local store = C.NewStore()
  n = Node(name, { kinds = { chron = true }, onMessage = function(kind, value, sender) n.results[#n.results + 1] = C.Receive(store, kind, value, sender) end })
  n.store, n.results = store, {}
  return n
end`;

run('Chronicle: two players tell the same run; each ends with the same one chapter, bosses by the union of their ids (never a sum), authors once, the note cleaned', {
  body: `${CHRON}
local alice, bob = chronNode("Alice"), chronNode("Bob")
local a = assert(C.Build({ boss(573, T), boss(574, T + 300, 2) }, { with = { "Bob" }, note = "Dug deep. |cffff0000red|r and |Hitem:1|h[x]|h" }))
local b = assert(C.Build({ boss(574, T + 310, 3), boss(575, T + 900) }, { note = "Bob was here" }))
C.Add(alice.store, "Alice", a); C.Add(bob.store, "Bob", b)
alice.comms:Send("chron", a, "GUILD"); drain(alice); flush("plain")
bob.comms:Send("chron", b, "GUILD"); drain(bob); flush("plain")
assert(bob.results[1] == "added" and alice.results[1] == "added", "the contributions did not cross: " .. tostring(bob.results[1]) .. " / " .. tostring(alice.results[1]))
for _, n in ipairs({ alice, bob }) do
  local ch = chaptersOf(n.store)
  assert(#ch == 1, n.name .. ": " .. #ch .. " chapters")
  local c = ch[1]
  assert(#c.bosses == 3 and c.bosses[1].enc == 573 and c.bosses[2].enc == 574 and c.bosses[3].enc == 575, n.name .. ": bosses")
  assert(c.bosses[2].tries == 3 and #c.bosses[2].by == 2, "the boss both told: most tries, two authors")
  assert(#c.authors == 2 and c.authors[1] == "Alice" and c.authors[2] == "Bob" and c.count == 2, "authors")
  assert(#c.notes == 2 and not c.notes[1].text:find("|", 1, true) and not c.notes[2].text:find("|", 1, true), "notes")
end
assert(ns.Backup.Serialize(chaptersOf(alice.store)) == ns.Backup.Serialize(chaptersOf(bob.store)), "the two books differ")
RES = "ok"`,
});

run('Chronicle: a newer revision replaces, the same or an older one changes nothing, another run or another day is another chapter, and a person named joins a contribution with no boss in common', {
  body: `${CHRON}
local s = C.NewStore()
local a1 = assert(C.Build({ boss(573, T) }, { note = "first", rev = 1 }))
local a2 = assert(C.Build({ boss(573, T) }, { note = "second", rev = 2 }))
assert(C.Add(s, "Alice", a1) == "added")
assert(C.Add(s, "Alice", a1) == "stale", "the same revision again")
assert(C.Add(s, "Alice", a2) == "replaced")
assert(C.Add(s, "Alice", a1) == "stale", "an older revision")
local ch = C.Chapters(s)
assert(#ch == 1 and ch[1].count == 1 and ch[1].notes[1].text == "second", "the revision did not replace")
-- the next day, the same dungeon: another chapter (newest first)
C.Add(s, "Alice", C.Build({ boss(573, T + 86400) }, {}))
-- another instance at the same time
local other = C.Build({ { kind = "boss", enc = 900, iid = 43, t = T + 100 } }, {})
C.Add(s, "Alice", other)
ch = C.Chapters(s)
assert(#ch == 3 and ch[1].t0 > ch[2].t0 or ch[1].t0 >= ch[2].t0, "chapters: " .. #ch)
assert(#ch == 3, "expected 3 chapters, got " .. #ch)
-- a run that overlaps in time and place but shares no boss and names nobody: not the same story
local carol = C.Build({ boss(600, T + 200) }, {})
C.Add(s, "Carol", carol)
assert(#C.Chapters(s) == 4, "joined without a reason")
-- the same, naming Alice: joined to Alice's run
local carol2 = C.Build({ boss(600, T + 200) }, { with = { "Alice" }, rev = 2 })
assert(C.Add(s, "Carol", carol2) == "replaced")
ch = C.Chapters(s)
assert(#ch == 3, "a named person did not join: " .. #ch)
RES = "ok"`,
});

run('Chronicle: what comes from outside is cleaned (bars, control marks, length, unknown fields, counts, types, version, the author the game reported), and a build with no boss id says so', {
  body: `${CHRON}
local s = C.NewStore()
local long = string.rep("word ", 100)
local raw = { v = 1, iid = 36, t0 = T, t1 = T + 60, rev = 1, by = "Mallory", evil = "x", boss = nil,
  bosses = { { enc = 573, t = T, tries = 2, evil = 1 }, { enc = -4 }, { enc = 0/0 }, { enc = "a" }, { enc = 573 } },
  with = { "Bob|cffff0000", long, "Dan" }, note = "|cffff0000red|r |Hitem:1|h[x]|h |TInterface/Icon:20|t" .. string.char(10, 9) .. "bell " .. long }
assert(C.Add(s, "Alice", raw) == "added")
local c = s.contribs["Alice|36|" .. T]
assert(c and c.by == "Alice" and c.evil == nil and #c.bosses == 1 and c.bosses[1].evil == nil and c.bosses[1].enc == 573, "fields or author")
assert(not c.note:find("|", 1, true) and not c.note:find("[%c]") and #c.note <= C.MAX_NOTE, "note: " .. tostring(c.note))
assert(c.with[1] == "Bob" .. "cffff0000" and #c.with[2] <= C.MAX_NAME and c.with[3] == "Dan", "names")
-- a note in letters of more than one byte is not cut through a letter
local acc = string.rep("ã", 300)
C.Add(s, "Bob", { v = 1, iid = 36, t0 = T, t1 = T, rev = 1, bosses = { { enc = 573 } }, note = acc })
local n2 = s.contribs["Bob|36|" .. T].note
assert(#n2 <= C.MAX_NOTE and #n2 % 2 == 0 and n2:match("^[ã]+$"), "cut through a letter")
-- bad ones
assert(C.Add(s, "X", { v = 2, iid = 36, t0 = T, t1 = T, rev = 1, bosses = { { enc = 1 } } }) == "bad: version")
assert(C.Add(s, "X", { v = 1, iid = 36, t0 = T + 5, t1 = T, rev = 1, bosses = { { enc = 1 } } }) == "bad: fields")
assert(C.Add(s, "X", { v = 1, iid = 36, t0 = T, t1 = T, rev = 1, bosses = {} }) == "bad: no boss")
assert(C.Add(s, "X", { v = 1, iid = "36", t0 = T, t1 = T, rev = 1, bosses = { { enc = 1 } } }) == "bad: fields")
assert(C.Add(s, "X", "text"):find("^bad"))
assert(C.Add(s, "", { v = 1 }) == "bad: author")
-- more than the ceiling of bosses
local many = {}
for i = 1, 40 do many[i] = { enc = i } end
C.Add(s, "Many", { v = 1, iid = 36, t0 = T, t1 = T, rev = 1, bosses = many })
assert(#s.contribs["Many|36|" .. T].bosses == C.MAX_BOSSES, "boss ceiling")
-- a build from pages with no id of the encounter invents nothing
local none, why = C.Build({ { kind = "boss", arg = "x", iid = 36, t = T }, { kind = "boss", arg = "y", enc = 5, t = T } }, {})
assert(none == nil and why == "no boss with an id", "an unnumbered boss was kept")
RES = "ok"`,
});

run('Chronicle: bars of a note that crosses the bus are gone on arrival, a store keeps at most MAX_CONTRIBS (the oldest go), a realistic contribution (five bosses, five names, a full note) is four chunks at most, and the store survives the diary serializer', {
  body: `${CHRON}
local alice, bob = chronNode("Alice"), chronNode("Bob")
-- sent raw, as a hostile client would: Comms and the serializer carry the bar through, the chronicle must clean it
alice.comms:Send("chron", { v = 1, iid = 36, t0 = T, t1 = T, rev = 1, bosses = { { enc = 573 } }, note = "hi |cffff0000red|r |TInterface/Icon:20|t" }, "GUILD")
drain(alice); flush("plain")
local c = bob.store.contribs["Alice|36|" .. T]
assert(c and not c.note:find("|", 1, true), "a bar arrived")
-- a realistic contribution: five bosses, five names, a full note
local five = {}
for i = 1, 5 do five[i] = boss(560 + i, T + i * 300, i % 3) end
local full = assert(C.Build(five, { with = { "Brother", "Sister", "Cousin", "Friend", "Knight" }, note = string.rep("a story of the road ", 14):sub(1, C.MAX_NOTE) }))
bus.sent = {}
alice.comms:Send("chron", full, "GUILD"); drain(alice)
assert(#bus.sent <= 4, "a realistic contribution took " .. #bus.sent .. " chunks")   -- about 730 bytes written; a chunk holds about 215
-- the ceiling of the store
local s = C.NewStore()
for i = 1, C.MAX_CONTRIBS + 50 do C.Add(s, "A", { v = 1, iid = 36, t0 = T + i * 10000, t1 = T + i * 10000, rev = 1, bosses = { { enc = 1 } } }) end
local n = 0
for _ in pairs(s.contribs) do n = n + 1 end
assert(n == C.MAX_CONTRIBS and #s.order == C.MAX_CONTRIBS, "store size " .. n)
assert(s.contribs["A|36|" .. (T + 10000)] == nil and s.contribs["A|36|" .. (T + (C.MAX_CONTRIBS + 50) * 10000)] ~= nil, "the oldest did not go first")
-- the store goes through the diary's serializer and comes back the same
local text = ns.Backup.Serialize(bob.store)
local back = ns.Backup.Deserialize(text)
assert(ns.Backup.Serialize(C.Chapters(back)) == ns.Backup.Serialize(C.Chapters(bob.store)), "the store changed through the serializer")
RES = "ok"`,
});

run('Chronicle: one author cannot push the others out of a full guild book, whatever dates they claim', {
  body: `${CHRON}
local s = C.NewStore()
local function add(by, t) return C.Add(s, by, { v = 1, iid = 36, t0 = t, t1 = t, rev = 1, bosses = { { enc = 1 } } }) end
local function of(by) local n = 0; for _, c in pairs(s.contribs) do if c.by == by then n = n + 1 end end return n end
for i = 1, 3 do assert(add("Honest", T + i) == "added") end
add("Friend", T + 10)
-- a flood with dates of the far future, which the oldest-first rule would have kept before everyone else's
for i = 1, C.MAX_CONTRIBS * 2 do add("Mallory", 4000000000 + i) end
assert(of("Honest") == 3 and of("Friend") == 1, "pushed out: honest " .. of("Honest") .. " friend " .. of("Friend"))
assert(of("Mallory") == C.MAX_CONTRIBS - 4 and #s.order == C.MAX_CONTRIBS, "the ceiling: " .. #s.order)
assert(not s.contribs["Mallory|36|4000000001"] and s.contribs["Mallory|36|" .. (4000000000 + C.MAX_CONTRIBS * 2)], "not the author's own oldest")
-- the others still have room for what they share next
assert(add("Honest", T + 20) == "added" and of("Honest") == 4 and #s.order == C.MAX_CONTRIBS)
RES = "ok"`,
});

run('Chronicle: a message from outside the guild channel says nothing in the chat, it is only logged', {
  pre: FOREVER + `
function IsInGuild() return true end
function GetGuildInfo(u) if u == "player" then return "Pena" end end`,
  body: `local C = ns.ChronicleTab
local said, old = {}, print
print = function(...) said[#said + 1] = table.concat({ ... }, " ") end
local c = ns.Chronicle.Build({ { kind = "boss", enc = 1, iid = 36, t = NOW } })
for i, channel in ipairs({ "WHISPER", "PARTY", "RAID", "INSTANCE_CHAT" }) do C.OnMessage("chron", c, "Stranger Other", channel, tostring(i)) end
local quiet = #said
C.OnMessage("chron", c, "Friend Other", "GUILD", "9")
print = old
assert(quiet == 0, "said: " .. tostring(said[1]))
assert(#said == 1, "the guild's own line was lost")
local store, n = C.Book(false), 0
for _, x in pairs(store.contribs) do n = n + 1; assert(x.by == "Friend Other") end
local log = 0
for _, e in ipairs(SkaldDB.chronicleLog) do if e.line:find("not kept", 1, true) then log = log + 1 end end
assert(n == 1 and log == 4, "kept " .. n .. " logged " .. log)
RES = "ok"`,
});

run('outside Forever the Bard keeps every piece', {
  body: `RES = (#ns.Bard.TRACKS == 33 and not ns.IsForever()) and "ok" or ("tracks=" .. #ns.Bard.TRACKS)`,
});

run('the voice "Of My People": a first install speaks it, an old one keeps its voice', {
  pre: `SkaldDB = nil`,
  body: `local fresh = SkaldDB.tone
RES = (fresh == "kin") and "ok" or ("fresh install tone=" .. tostring(fresh))`,
});

run('an install that had Skald before keeps the voice it had (none is epic)', {
  pre: `SkaldDB = { version = 1 }`,
  body: `RES = (SkaldDB.tone == nil) and "ok" or ("tone=" .. tostring(SkaldDB.tone))`,
});

run('the voice "Of My People": no number of level, the race speaks, no points on a goal, and choosing it tells old level pages again', {
  pre: `function UnitRace() return "Orc", "Orc", 2 end`,
  body: `SkaldDB.tone = nil
function UnitLevel() return 21 end; fire("PLAYER_LEVEL_UP", 21); runTimers()
local old
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "level" then old = e end end
local before = SkaldAPI.Render(old)
local rev = ns.layoutRev or 0
SkaldDB.tone = "kin"
local after = SkaldAPI.Render(old)
local P = ns.LOCALES.enUS.phrases
local orcish = false
for _, line in ipairs(P.race_Orc_kinLevel) do if after:find(line, 1, true) then orcish = true end end
local digits, generic = {}, 0
for lv = 22, 40 do function UnitLevel() return lv end; fire("PLAYER_LEVEL_UP", lv); runTimers() end
for _, e in ipairs(SkaldCharDB.entries) do
  if e.kind == "level" or e.kind == "milestone" then
    local t = SkaldAPI.Render(e):gsub("|c%x+", ""):gsub("|H.-|h", "")
    if t:find("%d") then digits[#digits + 1] = t end
  end
  if e.kind == "milestone" then for _, line in ipairs(P.tone_kin_milestone) do if SkaldAPI.Render(e):find(line, 1, true) then generic = generic + 1 end end end
end
local zones, raceZones = 0, 0
local draw = math.random
math.random = function(...) if select("#", ...) > 0 then return draw(...) end return 0.1 end   -- the voice draws its race lines three times in four: made certain here (once its eight lines are told lately, the common pool of the kind tells the page)
local here = 0   -- a page of a land is written once for each map: every land gets a map of its own
C_Map.GetBestMapForUnit = function() return 5000 + here end
C_Map.GetMapInfo = function(id) return { name = "Land", mapType = 3, parentMapID = 12 } end
for i = 1, 40 do here = i; NOW = NOW + 7200; function GetZoneText() return "Land " .. i end; fire("ZONE_CHANGED_NEW_AREA"); runTimers() end
math.random = draw
for _, e in ipairs(SkaldCharDB.entries) do if e.kind == "zone" then zones = zones + 1; if e.fl == "race_Orc_zone" then raceZones = raceZones + 1 end end end
local goal = { kind = "goal", arg = "level10", idx = 1 }
local goalText = SkaldAPI.Render(goal)
RES = (before:find("21", 1, true) and orcish and #digits == 0 and generic >= 1 and zones >= 20 and raceZones >= 8 and not goalText:find("points", 1, true)) and "ok"
  or ("before=" .. before .. " after=" .. after .. " digits=" .. table.concat(digits, " / ") .. " milestones=" .. generic .. " zones " .. raceZones .. "/" .. zones .. " goal=" .. goalText)`,
});

run('Skyborne by side: the Windshapers of the Horde and the High Order of the Alliance speak with their own lines, the common ones too, and a Skyborne with no side yet only the common ones', {
  pre: `function UnitRace() return "Skyborne", "Skyborne", 90 end
FACTION = "Horde"
function UnitFactionGroup() return FACTION, FACTION end`,
  body: `local P = ns.LOCALES.enUS.phrases
local function draw(n)
  local seen = {}
  for i = 1, n do NOW = NOW + 7200; function UnitLevel() return 2 + (i % 8) end; fire("PLAYER_LEVEL_UP", 2 + (i % 8)); runTimers()
    local e = SkaldCharDB.entries[#SkaldCharDB.entries]; if e.fl then seen[e.fl] = true end end
  return seen
end
local horde = draw(120)
SkaldDB.tone = "kin"
local e = { kind = "level", arg = "5", race = "Skyborne", idx = 1 }
local function leads(list, base) if type(list) ~= "table" or #list ~= #base + #P.tone_kin_level then return false end for i = 1, #base do if list[i] ~= base[i] then return false end end return true end
local hordeKin = SkaldAPI.PoolFor(e)
FACTION = "Alliance"
local allianceKin = SkaldAPI.PoolFor(e)
FACTION = "Neutral"
local neutralKin = SkaldAPI.PoolFor(e)
RES = (horde.race_SkyborneHorde_level and horde.race_Skyborne_level and not horde.race_SkyborneAlliance_level
  and leads(hordeKin, P.race_SkyborneHorde_kinLevel) and leads(allianceKin, P.race_SkyborneAlliance_kinLevel) and leads(neutralKin, P.race_Skyborne_kinLevel)) and "ok"
  or ("horde pools seen: " .. table.concat((function() local t = {} for k in pairs(horde) do t[#t+1] = k end return t end)(), ","))`,
});

run('/skald probe maps says the map under the player and the name the game gives each hand-drawn map of the Index', {
  body: `print_out = {}
SlashCmdList.SKALD("probe maps")
local said = table.concat(print_out, "\\n")
local count = 0
for _ in pairs(ns.ZoneCard.ART) do count = count + 1 end
RES = (count >= 8 and said:find("map under the player", 1, true) and said:find("1429", 1, true) and said:find("map_elwynn", 1, true) and (SkaldDB.errors == nil)) and "ok"
  or ("said: " .. said)`,
});

run('/skald perf starts the timing of the book, says the client, the pages and the state of the quest index, and raises no error', {
  body: `debugprofilestop = function() return os.clock() * 1000 end
print_out = {}
SlashCmdList.SKALD("perf")
local said = table.concat(print_out, "\\n")
RES = (said:find("perf: client", 1, true) and said:find("quest index", 1, true) and (SkaldDB.errors == nil)) and "ok"
  or ("said: " .. said .. " errors: " .. tostring(SkaldDB.errors and SkaldDB.errors[1]))`,
});

run('the game answers the weather as ONE table { type, intensity } (seen in Forever: /dump shows [1]={intensity=..,type=1}); rain, snow or sand strong enough writes one weather page of its kind, then not again for a while; a clear sky, a weak storm and an instance write none', {
  body: `local E = SkaldCharDB.entries
local function count() local n = 0 for _, e in ipairs(E) do if e.kind == "weather" then n = n + 1 end end return n end
local now = NOW or time()
local weather = {}
C_Weather = { GetCurrentWeather = function() return weather end }
function GetZoneText() return "Teldrassil" end
weather = {}; ns.CheckWeather()
local clear = count()
weather = { type = 0, intensity = 1 }; ns.CheckWeather()
weather = { type = 1, intensity = 0.2 }; ns.CheckWeather()
weather = { type = 4, intensity = 1 }; ns.CheckWeather()
local quiet = count() == 0 and clear == 0
local inside = true
function IsInInstance() return inside, "party" end
weather = { type = 1, intensity = 0.99 }; ns.CheckWeather()
local indoors = count() == 0
inside = false
ns.CheckWeather()
local one = count() == 1
ns.CheckWeather(); weather = { type = 2, intensity = 0.9 }; ns.CheckWeather()
local gap = count() == 1
SkaldCharDB.wxAt = SkaldCharDB.wxAt - 3000
ns.CheckWeather()
SkaldCharDB.wxAt = SkaldCharDB.wxAt - 3000
weather = { { type = 1, intensity = 0.9 } }; ns.CheckWeather()   -- a list of them is read too
local last
for _, e in ipairs(E) do if e.kind == "weather" then last = e end end
local text = last and SkaldAPI.Render(last) or ""
RES = (quiet and indoors and one and gap and count() == 3 and last.wk == "rain" and last.arg == "Teldrassil" and text:find("Teldrassil", 1, true) and (SkaldDB.errors == nil)) and "ok"
  or ("quiet " .. tostring(quiet) .. " indoors " .. tostring(indoors) .. " one " .. tostring(one) .. " gap " .. tostring(gap) .. " n " .. count() .. " text " .. text)`,
});

run('a level the game never told (levels 3 and 4 missed) is written afterwards, in its place, once, with no notice', {
  body: `local E = SkaldCharDB.entries
local fresh = #E
function UnitLevel(u) if u ~= "player" then return nil end return 5 end; pcall(ns.CatchUpLevels)
local freshOk = (#E == fresh)   -- a diary with no level page yet writes nothing back
function UnitLevel(u) if u ~= "player" then return nil end return 2 end; fire("PLAYER_LEVEL_UP", 2); runTimers()
table.insert(E, { t = NOW + 10, zone = "Teldrassil", kind = "quest", arg = "A quest", pl = 4, tier = 1, idx = 1 })
local toasts = 0
local before = SkaldAPI.entryHook
function UnitLevel(u) if u ~= "player" then return nil end return 5 end; fire("PLAYER_LEVEL_UP", 5); runTimers()
local seq = {}
for _, e in ipairs(E) do if e.kind == "level" or e.kind == "quest" then seq[#seq + 1] = e.kind .. ":" .. tostring(e.arg) end end
local first = table.concat(seq, " ")
ns.CatchUpLevels(); ns.CatchUpLevels()
local again = {}
for _, e in ipairs(E) do if e.kind == "level" or e.kind == "quest" then again[#again + 1] = e.kind .. ":" .. tostring(e.arg) end end
RES = (freshOk and first == "level:2 level:3 level:4 quest:A quest level:5" and table.concat(again, " ") == first
  and SkaldCharDB.stats.counts.level == 4) and "ok" or ("freshOk=" .. tostring(freshOk) .. " seq=" .. first .. " | " .. table.concat(again, " ") .. " counts=" .. tostring(SkaldCharDB.stats.counts.level))`,
});

run('the line that sets the scene is not the same for two pages of one evening (same phrase index, other minute)', {
  body: `SkaldDB.tone = "kin"
local seen, n = {}, 0
for i = 0, 9 do
  local text = SkaldAPI.Render({ kind = "level", arg = "5", idx = 5, hr = 18, t = 1793000000 + i * 600, race = "NoSuchRace" })
  local scene
  for _, l in ipairs(ns.LOCALES.enUS.AMBIENT.dusk) do if text:find(l, 1, true) then scene = l end end
  if scene and not seen[scene] then seen[scene] = true; n = n + 1 end
end
RES = (#ns.LOCALES.enUS.AMBIENT.dusk >= 8 and n >= 4) and "ok" or ("pool " .. #ns.LOCALES.enUS.AMBIENT.dusk .. ", distinct lines in ten pages: " .. n)`,
});

run('a standing or a pet already there in the first minutes of a diary is marked quietly; one earned later is written', {
  body: `local db = SkaldCharDB
function UnitLevel(u) return u == "player" and 2 or nil end
local before = count("goal")
db.stats.first = NOW - 300
db.rep = { Darnassus = 5 }
ns.CheckGoals()
local quiet = db.goals.repFriendly and db.goals.repFriendly.retro == true and count("goal") == before
NOW = NOW + 3600
db.rep.Darnassus = 6
ns.CheckGoals()
function UnitLevel(u) return u == "player" and 12 or nil end
local later = db.goals.repHonored and not db.goals.repHonored.retro and count("goal") == before + 1
RES = (quiet and later) and "ok" or ("quiet=" .. tostring(quiet) .. " later=" .. tostring(later) .. " goals=" .. (count("goal") - before))`,
});

run('/skald probe maps inside an instance says what the game calls it and its id', {
  body: `function IsInInstance() return true, "party" end
function GetInstanceInfo() return "The Deadmines", "party", 1, "Normal", 5, 0, false, 36 end
print_out = {}
SlashCmdList.SKALD("probe maps")
local said = table.concat(print_out, "\\n")
RES = (said:find("instance: The Deadmines | id 36 | type party | difficulty 1", 1, true) and SkaldDB.errors == nil) and "ok" or ("said: " .. said)`,
});

run('/skald probe events counts the events by name, keeps the payload of the new-looking ones, and lists them', {
  body: `SlashCmdList.SKALD("probe events")
fire("CAMPSITE_CONTRIBUTION", 42, "Cozy Fire"); fire("CAMPSITE_CONTRIBUTION", 43); fire("PLAYER_MONEY")
print_out = {}
SlashCmdList.SKALD("probe events list")
local said = table.concat(print_out, "\\n")
local log = SkaldDB.probeEvents
SlashCmdList.SKALD("probe events off")
RES = (SkaldDB.probeEvents.count.CAMPSITE_CONTRIBUTION == 2 and log.seen[1].ev == "CAMPSITE_CONTRIBUTION" and log.seen[1][2] == "Cozy Fire"
  and said:find("CAMPSITE_CONTRIBUTION x2", 1, true) and not said:find("PLAYER_MONEY", 1, true) and SkaldDB.probeAll == nil) and "ok"
  or ("said: " .. said)`,
});

// every profession that says it has a picture of its own has the file
{
  const src = fs.readFileSync(path.join(ADDONS, 'Skald', 'Skald.lua'), 'utf8');
  const block = (src.match(/K\.PF_ICONS = \{([^}]*)\}/) || [])[1] || '';
  const keys = [...block.matchAll(/(\w+) = true/g)].map(m => m[1]);
  const lost = keys.filter(k => !fs.existsSync(path.join(ADDONS, 'Skald', 'Textures', 'pf_' + k + '.tga')));
  if (keys.length >= 13 && !lost.length) console.log('  ok    every profession with a picture of its own has the file (' + keys.length + ')');
  else { failed++; console.log('  FAIL  pictures of the professions: ' + keys.length + ' named, missing: ' + lost.join(', ')); }
}

// every picture a look can ask for is in the folder
{
  const src = fs.readFileSync(path.join(ADDONS, 'Skald', 'Skald.lua'), 'utf8');
  const names = new Set();
  for (const m of src.matchAll(/(?:idle|active) = "(tab_[a-z_%]+)"/g)) {
    if (m[1].includes('%s')) for (const c of ['red', 'blue', 'green', 'gold']) names.add(m[1].replace('%s', c));
    else names.add(m[1]);
  }
  const lost = [...names].filter(n => !fs.existsSync(path.join(ADDONS, 'Skald', 'Textures', 'skald2', n + '.tga')));
  if (names.size >= 11 && !lost.length) console.log('  ok    every picture of the looks of the tabs is in the folder (' + names.size + ')');
  else { failed++; console.log('  FAIL  pictures of the looks of the tabs: ' + names.size + ' named, missing: ' + lost.join(', ')); }
}

// every instance with custom map art has its TGA texture
{
  const src = fs.readFileSync(path.join(ADDONS, 'Skald', 'ZoneCard.lua'), 'utf8');
  const block = (src.match(/ZC\.INSTANCE_ART\s*=\s*\{([\s\S]*?)\n\}/) || [])[1] || '';
  const names = [...block.matchAll(/\[\d+\]\s*=\s*"(map_[a-z_]+)"/g)].map(m => m[1]);
  const lost = names.filter(n => !fs.existsSync(path.join(ADDONS, 'Skald', 'Textures', 'skald2', n + '.tga')));
  if (names.length === 44 && !lost.length) console.log('  ok    every instance map has its texture (' + names.length + ')');
  else { failed++; console.log('  FAIL  instance map textures: ' + names.length + ' named, missing: ' + lost.join(', ')); }
}

// the pictures the PvP tab names are in the folder
{
  const src = fs.readFileSync(path.join(ADDONS, 'Skald', 'Pvp.lua'), 'utf8');
  const names = [...new Set([...src.matchAll(/"(pvp_[a-z_]+)"/g)].map(m => m[1]))];
  const lost = names.filter(n => !fs.existsSync(path.join(ADDONS, 'Skald', 'Textures', 'skald2', n + '.tga')));
  if (names.length === 3 && !lost.length) console.log('  ok    every picture of the PvP tab is in the folder (' + names.length + ')');
  else { failed++; console.log('  FAIL  PvP tab pictures: ' + names.length + ' named, missing: ' + lost.join(', ')); }
}

// every sketch of the Saga has its picture (they are named by joining a prefix, so checks.js does not see them)
{
  const src = fs.readFileSync(path.join(ADDONS, 'Skald', 'Saga.lua'), 'utf8');
  const line = (src.match(/local SKETCH = \{([^}]*)\}/) || [])[1] || '';
  const names = [...line.matchAll(/=\s*"([a-z_]+)"/g)].map(m => m[1]).flatMap(n => n === 'camp' ? ['camp_horde', 'camp_alliance'] : [n]);
  const lost = names.filter(n => !fs.existsSync(path.join(ADDONS, 'Skald', 'Textures', 'ui_saga_' + n + '.tga')));
  if (names.length >= 8 && !lost.length) console.log('  ok    every sketch of the Saga has its picture (' + names.length + ')');
  else { failed++; console.log('  FAIL  Saga sketches: ' + names.length + ' named, missing: ' + lost.join(', ')); }
}

run('retention keeps every page until the owner explicitly accepts, then preserves personal pages', {
  body: `local db=SkaldCharDB
db.entries={}; db.retentionAccepted=nil; db.retentionWarned=nil
for i=1,5000 do db.entries[i]={t=NOW-4000+i,kind="zone",arg="e"..i,idx=1} end
db.entries[1].fav=true; db.entries[2].kind="note"
local prompt={journal=db,entries=db.entries}
SkaldAPI.AddEntry("zone","new")
assert(#db.entries==5001 and __popup=="SKALD_RETENTION","pages removed before confirmation")
assert(db.retentionWarned,"no advance warning")
-- Closing/declining keeps the pages and does not accept deletion.
StaticPopupDialogs.SKALD_RETENTION.OnCancel(nil,prompt)
assert(not db.retentionAccepted and #db.entries==5001,"cancel changed data: "..#db.entries)
StaticPopupDialogs.SKALD_RETENTION.OnAccept(nil,prompt)
assert(db.retentionAccepted and #db.entries==5000,"accepted cap not applied")
assert(db.entries[1].arg=="e1" and db.entries[2].arg=="e2" and db.entries[3].arg=="e4","wrong pages retained")
-- Reviewing the choice and choosing Keep pages pauses future automatic removal too.
StaticPopupDialogs.SKALD_RETENTION.OnCancel(nil,prompt)
SkaldAPI.AddEntry("zone","held")
assert(#db.entries==5001 and not db.retentionAccepted,"keep choice ignored: "..#db.entries)
local replacement={}; for i=1,5001 do replacement[i]={kind="zone",arg="restored",t=NOW,idx=1} end
db.entries=replacement
StaticPopupDialogs.SKALD_RETENTION.OnAccept(nil,prompt)
assert(not db.retentionAccepted and #db.entries==5001,"stale prompt removed restored pages")
ns.ResetJournal(db)
assert(db.retentionAccepted==nil and db.retentionWarned==nil,"consent leaked to a fresh diary")
RES="ok"`,
});
run('undo restores live context afresh and rolls back both copies if refreshing fails', {
  pre: BK_PRE,
  body: `${BK}
local parts=B.Build().parts
SkaldAPI.AddEntry("zone","later")
B.Apply(B.Finish(importAll(parts)))
local before=snap()
local refresh=ns.RefreshDiary
ns.RefreshDiary=function() error("undo refresh failed") end
local ok,why=B.Undo()
ns.RefreshDiary=refresh
assert(not ok and tostring(why):find("undo refresh failed",1,true))
assert(snap()==before,"undo failure changed either diary")
SkaldCharDB.restoreUndo.state.flags={stale=true}
SkaldCharDB.restoreUndo.state.days={old={}}
assert(B.Undo())
assert(next(SkaldCharDB.flags)==nil and SkaldCharDB.days==nil and SkaldCharDB.skills==nil)
RES="ok"`,
});
for (const locale of ['enUS','ptBR','frFR','esES','esMX','deDE']) run('old pages follow the current voice and restore original wording: '+locale, {
  pre: `__locale="${locale}"`,
  body: `local P=ns.LOCALES[GetLocale()].phrases
local e={kind="weather",wk="rain",arg="Teldrassil",zone="Teldrassil",idx=1,fl="tone_humor_weather",voice="humor"}
SkaldDB.tone="humor"; local original=SkaldAPI.Render(e)
SkaldDB.tone="humble"; assert(SkaldAPI.PoolFor(e)==P.tone_humble_weather)
assert(SkaldAPI.Render(e)~=original)
SkaldDB.tone="epic"; assert(SkaldAPI.PoolFor(e)==P.weather_rain)
SkaldDB.tone="humor"; assert(SkaldAPI.Render(e)==original)
local legacy={kind="weather",wk="snow",arg="Dun Morogh",idx=1,fl="tone_humor_weather"}
SkaldDB.tone="humble"; assert(SkaldAPI.PoolFor(legacy)==P.tone_humble_weather)
assert(e.voice=="humor" and e.fl=="tone_humor_weather" and e.idx==1,"render mutated saved page")
RES="ok"`,
});

for (const locale of ['enUS', 'ptBR', 'frFR', 'esES', 'esMX', 'deDE']) run('editorial headings and Chronicle privacy follow the client language and the paper theme: ' + locale, {
  pre: `__locale="${locale}"`,
  body: `local L = ns.LOCALES[GetLocale()]
local heading = SkaldAPI.PageHeading(CreateFrame("Frame"), L.SEARCH_TAB, 0)
assert(heading:GetText() == L.SEARCH_TAB and heading.subtitle:GetText() == L.EDITORIAL.SEARCH, "heading caption is not localized")
local r = heading.subtitle:GetTextColor()
ns.SetDarkMode(true)
local dark = heading.subtitle:GetTextColor()
assert(dark ~= r and heading.subtitle:GetText() == L.EDITORIAL.SEARCH, "theme lost the caption or its contrast")
ns.SetDarkMode(false)
SlashCmdList.SKALD("chronicle demo")
local p = ns.ChronicleTab.panel
assert(p.privacy:GetText() == L.CHRONICLE.PRIVACY and p.privacy:IsShown(), "persistent privacy promise missing")
assert(p.factsHead:GetText() == L.CHRONICLE.FACTS and p.factsScroll:IsShown(), "outgoing facts are not available for review")
for _, key in ipairs({"share", "private", "dismiss"}) do
  p.actions[key]._OnClick(p.actions[key])
  assert(p.privacy:IsShown() and p.privacy:GetText() == L.CHRONICLE.PRIVACY, "action replaced the privacy promise")
end
assert(not p.memories[1].seal.frame:IsShown() and not p.memories[1].icon.frame:IsShown(), "citation still has repeated status ornaments")
RES="ok"`,
});

run('editorial journal rows keep the caption above the complete paragraph, rarity out of the reading ink and stored pages unchanged', {
  pre: SAVED(`{{ t=1792000000,kind="quest",arg="Editorial quest",tier=3,idx=1,zone="Darkshore",m=1439,fav=true,favNote="A margin to keep" }}`),
  body: `local e = SkaldCharDB.entries[1]
local before = ns.Backup.Serialize(SkaldCharDB.entries)
for _, dark in ipairs({false,true}) do
  ns.SetDarkMode(dark)
  assert(SkaldAPI.OpenEntry(e))
  local paragraph, caption
  for _, fs in ipairs(FONTS) do
    local s = fs:GetText()
    if fs:IsShown() and type(s)=="string" then
      if s:find("Editorial quest",1,true) then paragraph=fs end
      if s:find(ns.LOCALES.enUS.TIERS[3],1,true) and s:find(ns.LOCALES.enUS.TOAST_KIND.quest,1,true) then caption=fs end
    end
  end
  assert(paragraph and caption, "journal paragraph or caption missing")
  local p,c = paragraph._pt,caption._pt
  assert(p[2]==c[2] and p[3]<c[3], "caption is not above the aligned reading column")
  assert(not paragraph:GetText():find(ns.LOCALES.enUS.TIERS[3],1,true), "rarity repeated in the paragraph")
end
assert(ns.Backup.Serialize(SkaldCharDB.entries)==before, "layout changed the stored diary")
RES="ok"`,
});

run('editorial Chronicle review retains all outgoing bosses and the complete sender name before sharing', {
  pre: LIVE_BOOK,
  body: `function UnitName() return "Tester Other" end
SlashCmdList.SKALD("chronicle share on")
local C = ns.ChronicleTab
for i=1,7 do
  table.insert(SkaldCharDB.entries,{kind="boss",arg="Encounter "..i,enc=100+i,iid=36,t=NOW-600+i,tries=1})
end
C.Refresh()
local v,p = C.LiveView(),C.panel
for i=1,7 do
  assert(v.ownFacts:find("Encounter "..i,1,true) and p.facts:GetText():find("Encounter "..i,1,true), "outgoing boss hidden behind a summary")
end
assert(v.ownNames=="Tester Other" and p.names:GetText()=="Tester Other", "review shortened the sender's actual name")
assert(#SENT==0, "reviewing the contribution sent a message")
assert(p.privacy:IsShown() and p.actions.share:IsShown() and p.actions.private:IsShown() and p.actions.dismiss:IsShown(), "review lost the privacy promise or a decision")
RES="ok"`,
});

for (const locale of ['enUS','ptBR','frFR','esES','esMX','deDE']) run('Chronicle author memories: an unwritten contribution invites writing, actual notes keep their signatures and empty authors do not consume quote slots: '+locale, {
  pre: LIVE_BOOK + `\n__locale="${locale}"`,
  body: `local C,L=ns.ChronicleTab,ns.LOCALES[GetLocale()]
SlashCmdList.SKALD("chronicle share on")
local p=C.panel
assert(p.emptyMemory.title:IsShown() and not p.emptyMemory.write:IsShown(), "blank book offers writing without a contribution")
table.insert(SkaldCharDB.entries,{kind="boss",arg="A real encounter",enc=11,iid=36,t=NOW-120,tries=1})
C.Refresh()
assert(p.emptyMemory.write:IsShown(), "own expedition has no writing invitation")
local focused=false
p.noteBox.SetFocus=function() focused=true end
p.emptyMemory.write._OnClick(p.emptyMemory.write)
assert(focused and #SENT==0, "writing invitation sent something instead of focusing the editor")
p.actions.private._OnClick(p.actions.private)
local v=C.LiveView()
assert(#v.memories==0 and #v.memoryAuthors==1 and v.memoryAuthors[1]=="Tester", "an unwritten contribution became a signed quote")
assert(p.emptyMemory.title:GetText()==L.EDITORIAL.MEMORY_EMPTY_TITLE, "empty title is not localized")
assert(p.emptyMemory.text:GetText()==string.format(L.EDITORIAL.MEMORY_EMPTY_AUTHOR,"Tester"), "empty author invitation is not localized")
for _,m in ipairs(p.memories) do assert(not m.line:IsShown() and not m.note:IsShown() and not m.author:IsShown(), "empty memory kept quotation marks or a signature") end
local store=C.Book(false)
local before=ns.Backup.Serialize(store)
for _,dark in ipairs({true,false}) do
  ns.SetDarkMode(dark)
  assert(p.emptyMemory.title:IsShown() and p.emptyMemory.write:IsShown(), "theme lost the invitation")
  assert(p.privacy:IsShown() and p.privacy:GetText()==L.CHRONICLE.PRIVACY, "theme lost the privacy promise")
end
assert(ns.Backup.Serialize(store)==before, "presentation rewrote the contribution")
for _,name in ipairs({"A Blank","B Blank","C Writer","D Writer"}) do
  local note=name:find("Writer",1,true) and ("Memory of "..name) or nil
  local c=assert(ns.Chronicle.Build({{kind="boss",enc=11,iid=36,t=NOW-120}}, {note=note}))
  assert(ns.Chronicle.Add(store,name,c)=="added")
end
C.Refresh();v=C.LiveView()
assert(#v.memories==2 and v.memories[1].by=="C Writer" and v.memories[2].by=="D Writer", "empty authors hid the actual memories")
assert(not p.emptyMemory.title:IsShown() and not p.emptyMemory.text:IsShown() and not p.emptyMemory.write:IsShown(), "invitation overlaps written memories")
p.memories[1].note.GetStringHeight=function() return 14 end
p.memories[2].note.GetStringHeight=function() return 28 end
C.Refresh()
for i,m in ipairs(p.memories) do
  assert(m.note:IsShown() and m.author:IsShown() and m.line:IsShown(), "written quote hidden")
  assert(m.author:GetText()=="— "..v.memories[i].by, "quote lost its author")
  assert(m.author._pt[3]==m.note._pt[3]-m.note:GetHeight()-2, "signature is separated from its actual text")
end
assert(#SENT==0 and p.factsScroll:IsShown() and p.names:IsShown() and p.actions.dismiss:IsShown(), "viewing memories changed sharing or hid the review")
SlashCmdList.SKALD("chronicle demo")
assert(not p.emptyMemory.title:IsShown() and p.memories[1].note:IsShown(), "switching to demo kept the empty invitation")
assert(not SkaldDB.errors or #SkaldDB.errors==0, "author memories logged an error")
RES="ok"`,
});

run('shared footers: Chronicle contents, chapter clicks, corners and demo keep the current folio in sync', {
  pre: LIVE_BOOK,
  body: `SlashCmdList.SKALD("chronicle share on")
local C = ns.ChronicleTab
for i=1,2 do
 local contribution = ns.Chronicle.Build({{kind="boss",arg="Boss "..i,enc=i,iid=36,t=NOW-i*86400}})
 C.OnMessage("chron",contribution,"Friend Other","GUILD",tostring(90+i))
end
local win = _G.SkaldFrame
win:Show(); win:ShowSection("chronicle",true)
C.page=0; C.Refresh()
local prev,nextB
for _,f in ipairs(frames) do
 if rawget(f,"cornerSide")=="l" then prev=f elseif rawget(f,"cornerSide")=="r" then nextB=f end
end
local function folio(left,total)
 assert(win.footers[1]:IsShown() and win.footers[2]:IsShown(),"Chronicle lost its folios")
 assert(win.footers[1].page==left and win.footers[2].page==left+1,"stale Chronicle folio")
 assert(win.footers[1].total==total,"stale Chronicle page count")
end
folio(1,6)
assert(not prev:IsEnabled() and nextB:IsEnabled(),"contents corners disagree")
click(C.summary.chapters[2]); folio(5,6)
assert(prev:IsEnabled() and not nextB:IsEnabled(),"last chapter corners disagree")
click(prev); folio(3,6)
click(prev); folio(1,6)
ns.SetDarkMode(true); click(nextB); folio(3,6)
SlashCmdList.SKALD("chronicle demo"); folio(1,2)
assert(not prev:IsEnabled() and not nextB:IsEnabled(),"demo retained live corners")
assert(#SENT==0,"reading the Chronicle sent a contribution")
assert(not SkaldDB.errors or #SkaldDB.errors==0,"Chronicle logged a layout error")
RES="ok"`,
});

run('Chronicle memories: long quotations keep every line, scroll within their section and reset for another chapter', {
  pre: LIVE_BOOK,
  body: `SlashCmdList.SKALD("chronicle share on")
local C=ns.ChronicleTab
for i=1,2 do
 local c=ns.Chronicle.Build({{kind="boss",arg="Rhahk'Zor",enc=1,iid=36,t=NOW-600+i*10}}, {note=string.rep("A memory to keep. ",15)})
 C.OnMessage("chron",c,"Companion "..i,"GUILD",tostring(200+i))
end
local old=ns.Chronicle.Build({{kind="boss",arg="Mutanus",enc=2,iid=43,t=NOW-86400}}, {note="A short memory."})
C.OnMessage("chron",old,"Another Friend","GUILD","203")
local p=C.panel
for i,m in ipairs(p.memories) do
 m.note.GetStringHeight=function(self) return #(self:GetText() or "")>50 and (112-i*14) or 14 end
end
local win=_G.SkaldFrame;win:Show();win:ShowSection("chronicle",true)
C.page=1;C.Refresh()
local saved=ns.Backup.Serialize(SkaldDB.chronicle)
local box=p.memoryScroll
assert(box:IsShown() and p.memoryThumb:IsShown(),"long accounts have no visible scroll affordance")
for _,m in ipairs(p.memories) do assert(m.note:GetHeight()==m.note:GetStringHeight(),"quotation was clipped") end
assert(p.memories[2].note._pt[3]<p.memories[1].author._pt[3]-16,"quotations overlap")
local range=p.memoryChild:GetHeight()-box:GetHeight()
box._OnMouseWheel(box,-999)
assert(box:GetVerticalScroll()==range and range>0,"cannot reach the last signature")
ns.SetDarkMode(true);C.Refresh()
assert(box:GetVerticalScroll()==range,"theme refresh lost the reading position")
C.page=2;C.Refresh()
assert(box:GetVerticalScroll()==0 and not p.memoryThumb:IsShown(),"short chapter retained the previous scroll")
box._OnMouseWheel(box,-999)
assert(box:GetVerticalScroll()==0,"short account scrolled out of view")
assert(ns.Backup.Serialize(SkaldDB.chronicle)==saved and #SENT==0,"reading changed or sent the guild book")
assert(not SkaldDB.errors or #SkaldDB.errors==0,"scrolling logged an error")
RES="ok"`,
});

run('layout review: Chronicle contents scroll past eight expeditions and chapters, open the right record and preserve the book', {
  pre: LIVE_BOOK,
  body: `SlashCmdList.SKALD("chronicle share on")
local C=ns.ChronicleTab
SkaldCharDB.entries={}
for i=1,20 do
 local e={kind="boss",arg="Boss "..i,enc=1,iid=36,t=NOW-i*86400}
 table.insert(SkaldCharDB.entries,1,e)
 C.OnMessage("chron",ns.Chronicle.Build({e}),"Friend Other","GUILD",tostring(300+i))
end
local saved=ns.Backup.Serialize(SkaldDB.chronicle)
local win=_G.SkaldFrame;win:Show();win:ShowSection("chronicle",true)
C.page=0;C.Refresh()
local v=C.LiveView()
assert(#v.chapterRows==20 and #v.expeditions==20,"contents silently dropped older adventures")
local columns={C.summary.mineColumn,C.summary.chapterColumn}
for _,col in ipairs(columns) do
 col.area._OnMouseWheel(col.area,-999)
 assert(col.area:GetVerticalScroll()>0 and col.area.thumb:IsShown(),"crowded contents cannot scroll")
 assert(col.rows[8].meta:GetText():find(date(ns.LOCALES.enUS.CHRONICLE.DATE_FORMAT,NOW-20*86400),1,true),"last adventure is unreachable")
end
local offset=columns[2].area:GetVerticalScroll()
ns.SetDarkMode(true)
assert(columns[2].area:GetVerticalScroll()==offset,"theme change lost contents position")
click(C.summary.chapters[8])
assert(C.page==20 and win.footers[1].page==41,"chapter click opened a different adventure")
C.page=0;C.Refresh();click(C.summary.mine[8])
assert(C.selected==v.expeditions[20].key,"expedition click selected the wrong source")
assert(ns.Backup.Serialize(SkaldDB.chronicle)==saved and #SENT==0,"browsing modified or sent the guild book")
assert(not SkaldDB.errors or #SkaldDB.errors==0,"contents logged an error")
RES="ok"`,
});

run('layout review: common buttons retain selection, disabled state and full labels through hover and theme changes', {
  body: `local b=SkaldAPI.MakeButton(CreateFrame("Frame"),100,26,"A label")
b.text.SetFontObject=function(self,font) self.testFont=font end
b.text.GetStringWidth=function(self) return #(self:GetText() or "")*(self.testFont=="SkaldSmall" and 4 or 6) end
b:SetActive(true);b:SetEnabled(false)
local alpha=b:GetAlpha();b._OnEnter(b)
assert(b.active and not b:IsEnabled() and b:GetAlpha()==alpha,"hover revived a disabled control")
ns.SetDarkMode(true)
assert(b.active and not b:IsEnabled() and b:GetAlpha()==alpha,"theme revived a disabled control")
b:SetEnabled(true);b._OnEnter(b)
assert(b:IsEnabled() and b:GetAlpha()==1,"dark hover reduced label contrast")
b:SetLabel(string.rep("Long label ",20))
assert(b.labelFits==false and b.text:GetText()==string.rep("Long label ",20),"long label lost its full wording")
b:SetLabel("Short")
assert(b.labelFits and b.text.testFont=="SkaldControl","short label kept reduced type")
ns.SetDarkMode(false);b._OnLeave(b)
assert(b.active and b:GetAlpha()==1,"leaving the control lost its state")
RES="ok"`,
});

for (const locale of ['enUS','ptBR','frFR','esES','esMX','deDE']) run('layout review: empty diary, search and guild pages remain informative and clear when data appears: '+locale, {
  pre: LIVE_BOOK+`\n__locale="${locale}"`,
  body: `local L=ns.LOCALES[GetLocale()]
SkaldCharDB.entries={};ns.layoutRev=(ns.layoutRev or 0)+1
local saved=ns.Backup.Serialize(SkaldCharDB.entries)
SkaldAPI.OpenSection("index")
local win=_G.SkaldFrame
assert(win.sides[1].emptyState:IsShown() and win.sides[1].emptyState.title:GetText()==L.EDITORIAL.DIARY_EMPTY_TITLE,"empty diary has no opening invitation")
win:ShowSection("search",true)
local p
for _,frame in ipairs(frames) do if rawget(frame,"searchBox") then p=frame end end
assert(p.emptyState:IsShown(),"initial search page is blank")
p.searchBox:SetText("unmatched needle");p.searchBox._OnTextChanged(p.searchBox,true);runTimers()
assert(p.emptyState:IsShown() and p.emptyState.title:GetText()==L.SEARCH_NONE,"empty results have no guidance")
SlashCmdList.SKALD("chronicle share on")
local C=ns.ChronicleTab;C.page=0;C.Refresh()
assert(C.summary.mineColumn.empty:IsShown() and C.summary.chapterColumn.empty:IsShown(),"empty contents have no guidance")
C.page=1;C.Refresh()
assert(C.panel.chapterEmpty:IsShown() and C.panel.reviewEmpty:IsShown() and not C.panel.bossScroll:IsShown(),"empty chapter retained expedition decoration")
assert(ns.Backup.Serialize(SkaldCharDB.entries)==saved and #SENT==0,"empty pages created or shared diary content")
SkaldCharDB.entries={{kind="note",arg="unmatched needle | a memory",idx=1,t=NOW}}
ns.layoutRev=(ns.layoutRev or 0)+1
win:ShowSection("search",true)
assert(not p.emptyState:IsShown() and p.rows[1]:IsShown(),"search invitation obscures real results")
local tooltipLines={}
GameTooltip.AddLine=function(_,text) tooltipLines[#tooltipLines+1]=text end
p.rows[1]._OnEnter(p.rows[1])
assert(tooltipLines[2]=="unmatched needle || a memory","search tooltip interpreted the player's punctuation as markup")
assert(not SkaldDB.errors or #SkaldDB.errors==0,"empty-state navigation logged an error")
RES="ok"`,
});

run('Chronicle chapter context: the review follows the chapter, drafts stay with their expedition and actions use the displayed source', {
 pre: LIVE_BOOK,
 body: `local C=ns.ChronicleTab
local old={kind="boss",arg="Old guardian",enc=1,iid=36,t=NOW-3*86400,tries=1}
local newer={kind="boss",arg="Recent guardian",enc=2,iid=43,t=NOW-120,tries=1}
SkaldCharDB.entries={old,newer}
SlashCmdList.SKALD("chronicle share on")
local store=C.Book(true)
for _,e in ipairs({old,newer}) do assert(ns.Chronicle.Add(store,"Friend Other",assert(ns.Chronicle.Build({e})))=="added") end
local before=ns.Backup.Serialize(store)
local p=C.panel
local function openChapter(index)
 C.selected=nil;C.page=index;C.Refresh()
 return C.LiveView()
end
local v=openChapter(2)
local oldKey=C.OwnKey(v.own)
assert(v.own.iid==36 and v.bosses[1]=="Old guardian", "older chapter prepares the newest dungeon")
assert(C.state.ownKey==oldKey and p.facts:GetText():find("Old guardian",1,true), "review does not match the displayed source")
p.noteBox:SetText("Old expedition draft");p.noteBox._OnTextChanged(p.noteBox,true)
v=openChapter(1)
assert(v.own.iid==43 and p.noteBox:GetText()=="", "older draft crossed into another expedition")
p.noteBox:SetText("Recent expedition draft");p.noteBox._OnTextChanged(p.noteBox,true)
openChapter(2)
assert(p.noteBox:GetText()=="Old expedition draft", "older draft was lost")
assert(ns.Backup.Serialize(store)==before and #SENT==0, "reading wrote or sent a contribution")
click(p.actions.share);drain()
local shared
for _,c in pairs(store.contribs) do if c.by=="Tester" then shared=c end end
assert(shared and shared.iid==36 and shared.bosses[1].enc==1 and shared.note=="Old expedition draft", "Share sent a different expedition or its draft")
assert(C.OwnState(oldKey)=="sent", "Share stamped the wrong expedition")
openChapter(1)
assert(p.noteBox:GetText()=="Recent expedition draft", "sharing another chapter lost the recent draft")
local count=#SENT
C.LiveAction("share","Stale source","36:1");drain()
assert(#SENT==count, "an absent explicit source fell back to the newest expedition")
assert(not SkaldDB.errors or #SkaldDB.errors==0, "chapter context logged an error")
RES="ok"`,
});

run('Chronicle chapter context: an unshared personal expedition has a matching local preview and unrelated guild chapters have no personal review', {
 pre: LIVE_BOOK,
 body: `local C=ns.ChronicleTab
local own={kind="boss",arg="My recent guardian",enc=2,iid=43,t=NOW-120,tries=1}
SkaldCharDB.entries={own}
SlashCmdList.SKALD("chronicle share on")
local store=C.Book(true)
assert(ns.Chronicle.Add(store,"Friend Other",assert(ns.Chronicle.Build({{kind="boss",enc=1,iid=36,t=NOW-86400}})))=="added")
local before=ns.Backup.Serialize(store)
C.selected=nil;C.page=1;C.Refresh()
local v=C.LiveView()
assert(not v.own and not C.panel.actions.share:IsShown(), "unrelated guild chapter offers the latest personal dungeon")
C.selected=C.Expeditions()[1].key;C.page=1;C.Refresh();v=C.LiveView()
assert(v.localPreview and v.own.iid==43 and v.bosses[1]=="My recent guardian", "personal preview uses an unrelated guild chapter")
assert(v.map==ns.ZoneCard.INSTANCE_ART[43] and C.state.ownKey==C.selected, "personal preview has a different map or source")
assert(C.panel.actions.share:IsShown() and C.panel.emptyMemory.write:IsShown(), "personal preview cannot be reviewed")
assert(C.panel.emptyMemory.seal.texture._tex:match("dd_scroll$"), "empty memory uses an unrelated wax stamp")
assert(ns.Backup.Serialize(store)==before and #SENT==0, "local preview changed or sent the shared book")
RES="ok"`,
});

run('Bard layout: music-off keeps the illustration, separates the warning and preserves control spacing and audio settings', {
 body: `SkaldAPI.OpenSection("bard")
local p
for _,f in ipairs(frames) do if rawget(f,"mainButton") then p=f end end
assert(p,"missing Bard")
local before=ns.Backup.Serialize(MUSIC.cvars)
for _,dark in ipairs({false,true}) do
 ns.SetDarkMode(dark)
 for _,enabled in ipairs({"0","1"}) do
  MUSIC.cvars.Sound_EnableMusic=enabled;p.Refresh();p.Animate()
  assert(p.hearth:IsShown(), "music-off left an empty illustration area")
  assert(p.off:IsShown()==(enabled=="0") and p.clock:IsShown()==(enabled=="1"), "warning and clock overlap")
  assert(-p.hearth._pt[3]+p.hearth:GetHeight() < -p.song._pt[3], "illustration touches the song")
  assert(-p.off._pt[3]+p.off:GetHeight() < -p.mainButton._pt[3], "warning touches transport")
  for _,item in pairs(p.orderItems) do
   assert(-p.mainButton._pt[3]+p.mainButton:GetHeight() < -item._pt[3], "transport touches playback order")
   assert(-item._pt[3]+item:GetHeight() < -p.volumeLabel._pt[3], "order touches the volume label")
  end
  assert(-p.volumeBar._pt[3]+16 < -p.hudName._pt[3], "volume knob touches the closed-book setting")
 end
end
assert(ns.Backup.Serialize(MUSIC.cvars)==before, "layout changed the audio settings")
RES="ok"`,
});

for (const locale of ['enUS','ptBR','frFR','esES','esMX','deDE']) run('PvP layout: chapter navigation, empty guidance and common folios stay consistent in '+locale, {
 pre: `__locale="${locale}"`,
 body: `local P=ns.Pvp
P.Command("on");SkaldAPI.OpenSection("pvp")
local win=_G.SkaldFrame
local p
for _,f in ipairs(frames)do if rawget(f,"chapterButtons")then p=f end end
assert(p,"missing PvP panel")
local before=ns.Backup.Serialize(SkaldCharDB)
local bg=p.subs[2]
p.chapterButtons[2]._OnClick(p.chapterButtons[2])
assert(bg.emptyState:IsShown() and bg.emptyFields:IsShown(),"empty battleground guidance missing")
assert(bg.emptyState._pt[3]==bg.emptyFields._pt[3],"empty guidance is not aligned across pages")
assert(bg.leftHeading.subtitle and bg.leftHeading.rule and bg.rightHeading.subtitle and bg.rightHeading.rule,"private heading layout remains")
for _,b in ipairs(p.chapterButtons)do
 assert(-b._pt[3]>=SkaldAPI.PageStyle.ruleY+SkaldAPI.PageStyle.ruleH+8,"chapter link overlaps the heading rule")
 assert(-b._pt[3]+b:GetHeight()+12<=-bg.emptyState._pt[3],"chapter link touches empty guidance")
end
local function folio(first,total)
 assert(win.footers[1]:IsShown() and win.footers[2]:IsShown(),"PvP folios hidden")
 assert(win.footers[1].page==first and win.footers[2].page==first+1 and win.footers[1].total==total,"wrong PvP folio")
end
folio(5,8)
p.pager.Turn(1);folio(7,8)
assert(p.subs[3].emptyState.title:GetText()==ns.PVP_CHAPTER_TEXT[GetLocale()].ARENA_EMPTY,"arena availability lost")
p.pager.Turn(-1);folio(5,8)
p.chapterButtons[1]._OnClick(p.chapterButtons[1]);folio(1,8)
p.subs[1].rivalLink._OnClick(p.subs[1].rivalLink);folio(3,8)
assert(p.rivalPanel.empty:IsShown(),"empty rivals have no guidance")
for _,dark in ipairs({true,false})do
 ns.SetDarkMode(dark);folio(3,8)
end
assert(ns.Backup.Serialize(SkaldCharDB)==before,"navigation changed the diary")
SkaldCharDB.stats.bgFields={}
for i=1,8 do SkaldCharDB.stats.bgFields["n:Field "..i]={n="Field "..i,w=9-i,l=i}end
local filled=ns.Backup.Serialize(SkaldCharDB)
p.chapterButtons[2]._OnClick(p.chapterButtons[2]);folio(5,10)
assert(not bg.emptyState:IsShown() and not bg.emptyFields:IsShown(),"empty guidance obscures populated fields")
p.pager.Turn(1);folio(7,10)
assert(bg.fieldRows[1].name:GetText()~="" and bg.fieldRows[3].name:GetText()=="","second field page retained stale rows")
p.pager.Turn(1);folio(9,10)
assert(ns.Backup.Serialize(SkaldCharDB)==filled,"field navigation changed match totals")
assert(not SkaldDB.errors or #SkaldDB.errors==0,"PvP layout logged an error")
RES="ok"`,
});

// The key binding: Bindings.xml runs SkaldAPI.ToggleBook, which must do what /skald alone does,
// in a section "Skald" of its own in Key Bindings; its name comes from the language of the client.
{
  const xml = fs.readFileSync(path.join(ADDONS, 'Skald', 'Bindings.xml'), 'utf8');
  const m = xml.match(/<Binding name="SKALD_TOGGLE" category="Skald">([\s\S]*?)<\/Binding>/);
  if (!m) throw new Error('Bindings.xml has no SKALD_TOGGLE binding in a Skald category');
  const press = m[1].trim();
  for (const [loc, name, client] of [['enUS', 'Open or close the diary', ''], ['ptBR', 'Abrir ou fechar o diário', ''],
      ['frFR', 'Ouvrir ou fermer le journal', ''], ['esES', 'Abrir o cerrar el diario', ''],
      ['esMX', 'Abrir o cerrar el diario', ''], ['deDE', 'Tagebuch öffnen oder schließen', ''],
      ['enUS', 'Open or close the diary', 'forever']]) {
    run(`key binding opens and closes the book like /skald: ${loc}${client ? ' (' + client + ')' : ''}`, {
      pre: (client ? FOREVER : '') + `__locale="${loc}"`,
      body: `assert(BINDING_NAME_SKALD_TOGGLE=="${name}","binding name not localised: "..tostring(BINDING_NAME_SKALD_TOGGLE))
local open=SkaldAPI.IsBookOpen
assert(not open(),"book open before the key")
${press}
assert(open(),"the key did not open the book")
${press}
assert(not open(),"the key did not close the book")
SlashCmdList.SKALD("")
assert(open(),"/skald did not open the book")
${press}
assert(not open(),"the key did not close a book opened by /skald")
assert(not SkaldDB.errors or #SkaldDB.errors==0,"the key logged an error")
RES="ok"`,
    });
  }
}

// Found reading the user's own diaries (2026-12-23).
const DOOR = `INSIDE, IZONE, DEAD = false, "Elwynn Forest", false
function IsInInstance() if INSIDE then return true, "party" end return false, "none" end
function GetInstanceInfo() return "The Deadmines", "party", 1, "Normal", 5, 0, false, 36 end
function GetZoneText() return IZONE end
function UnitIsDead() return false end; function UnitIsGhost() return DEAD end
function IsInGroup() return true end
function UnitExists(u) return u == "party1" end
function UnitName(u) if u == "party1" then return "Brann", "Bronze" end return "Tester" end`;
const LAST = `local function lastOf(k) for i = #SkaldCharDB.entries, 1, -1 do local e = SkaldCharDB.entries[i]; if e.kind == k then return e end end end`;

for (const [client, extra] of [['Classic', ''], ['Forever', FOREVER]]) run('a run through a dungeon is summed up after leaving it; the walk of a spirit does not end it: ' + client, {
  pre: extra + DOOR,
  body: `${LAST}
INSIDE = true; fire("ZONE_CHANGED_NEW_AREA")   -- at the door the zone still has the name of the land outside
assert(SkaldCharDB.run and SkaldCharDB.run.iid == 36 and SkaldCharDB.run.n == "The Deadmines", "no run started, or under the name of the land")
IZONE = "The Deadmines"
NOW = NOW + 600; fire("BOSS_KILL", 1, "Rhahk'Zor")
NOW = NOW + 300; DEAD = true; fire("PLAYER_DEAD")
INSIDE, IZONE = false, "Westfall"; fire("ZONE_CHANGED_NEW_AREA")
NOW = NOW + 120; DEAD = false; INSIDE, IZONE = true, "The Deadmines"; fire("ZONE_CHANGED_NEW_AREA")
assert(SkaldCharDB.run and SkaldCharDB.run.b == 1, "the spirit's walk ended the run")
NOW = NOW + 400; fire("ENCOUNTER_START", 2, "Sneed"); fire("ENCOUNTER_END", 2, "Sneed", 1, 5, 0)
NOW = NOW + 500; fire("ENCOUNTER_END", 3, "Edwin VanCleef", 1, 5, 1); fire("BOSS_KILL", 3, "Edwin VanCleef")
NOW = NOW + 60; INSIDE, IZONE = false, "Westfall"; fire("ZONE_CHANGED_NEW_AREA")
assert(count("recap") == 0, "summed up at the door")
NOW = NOW + 700; IZONE = "Duskwood"; fire("ZONE_CHANGED_NEW_AREA")
local e = lastOf("recap")
assert(e, "no page of the run")
assert(e.b == 2 and e.d == 1 and e.wp == 1 and e.dur == 1980 and e.iid == 36 and e.zm == nil, "b=" .. tostring(e.b) .. " d=" .. tostring(e.d) .. " wp=" .. tostring(e.wp) .. " dur=" .. tostring(e.dur) .. " zm=" .. tostring(e.zm))
assert(type(e.with) == "table" and e.with[1] == "Brann-Bronze", "the group was not kept")
local text = SkaldAPI.Render(e)
assert(text:find("2 bosses felled", 1, true) and text:find("1 fall of mine", 1, true) and text:find("0h 33m", 1, true) and text:find("Brann", 1, true), text)
assert(SkaldCharDB.run == nil, "the run was kept")
INSIDE, IZONE = true, "The Deadmines"; fire("ZONE_CHANGED_NEW_AREA"); NOW = NOW + 200
INSIDE, IZONE = false, "Westfall"; fire("ZONE_CHANGED_NEW_AREA"); NOW = NOW + 700; IZONE = "Duskwood"; fire("ZONE_CHANGED_NEW_AREA")
assert(count("recap") == 1, "a visit with no boss was summed up")
assert(ns.Search.GROUPS[3].kinds.recap and SkaldAPI.BuildExport("reader", "all"), "not searchable")
assert(not SkaldDB.errors or #SkaldDB.errors == 0, "an error was logged")
RES = "ok"`,
});

for (const locale of ['enUS', 'ptBR', 'frFR', 'esES', 'esMX', 'deDE']) run('the pages of a run already in a diary are told, by how it went: ' + locale, {
  pre: `__locale="${locale}"`,
  body: `local P = ns.LOCALES[GetLocale()].phrases
for _, case in ipairs({ { 0, 0, "recapClean" }, { 0, 1, "recap" }, { 1, 0, "recap" }, { 6, 2, "recapHard" } }) do
  for idx = 1, 11 do
    local e = { kind = "recap", arg = "Altaforja", zone = idx % 2 == 0 and "Altaforja" or "Loch Modan", iid = 3065, zm = 1455, idx = idx, b = 4, d = case[1], wp = case[2], dur = 3720, t = NOW }
    assert(SkaldAPI.PoolFor(e) == P[case[3]] and #P[case[3]] == 11, case[3])
    local text = SkaldAPI.Render(e)
    assert(text:find("4", 1, true) and text:find("02", 1, true) and not text:find("[{}%%]") and not text:find("Altaforja", 1, true), text)
  end
end
RES = "ok"`,
});

run('a spirit taken out of a dungeon does not find a new land under its name', {
  pre: DOOR + `
C_Map.GetBestMapForUnit = function() return 12 end`,
  body: `INSIDE, IZONE = true, "Shadowfang Keep"; fire("ZONE_CHANGED_NEW_AREA")
local lands = count("zone")
DEAD = true; fire("PLAYER_DEAD"); INSIDE = false; fire("ZONE_CHANGED_NEW_AREA")
assert(count("zone") == lands and not SkaldCharDB.visited["Shadowfang Keep"], "the dungeon was written as a land")
IZONE = "Silverpine Forest"; fire("ZONE_CHANGED_NEW_AREA")
assert(count("zone") == lands + 1, "the real land was lost")
RES = "ok"`,
});

run('the reminder of the last visit tells the level of the diary when the client answers an old one', {
  pre: SAVED(`{ { kind = "level", arg = 5, t = 1792000000, zone = "Darkshore", idx = 1 } }`, `resume = { t = 1792000000, zone = "Darkshore", level = 2, quests = {} }`) + `
function UnitLevel() return 5 end`,
  body: `local shown
ns.ShowResumeCard = function(d) shown = d end
SkaldCharDB.resume = { t = NOW - 90000, zone = "Darkshore", level = 2, quests = {} }
SlashCmdList.SKALD("resume")
assert(shown == nil or shown.level == 5, "the card told level " .. tostring(shown and shown.level))
function UnitLevel() return 2 end
fire("PLAYER_LOGOUT")
SkaldCharDB.resume.t = NOW - 90000
local said = {}
local old = print; print = function(...) said[#said + 1] = table.concat({ ... }, " ") end
SlashCmdList.SKALD("resume"); print = old
local all = table.concat(said, " ") .. tostring(shown and shown.level)
assert(all:find("5", 1, true) and not all:find("evel 2", 1, true), all)
RES = "ok"`,
});

run('a new diary does not open with the goal of a standing every character starts with', {
  pre: `function UnitLevel() return 1 end`,
  body: `local real = SkaldAPI.GameFacts
SkaldCharDB.entries, SkaldCharDB.goals, SkaldCharDB.goalsInit = {}, {}, true
SkaldCharDB.goalsVer = 99
SkaldCharDB.stats.first = nil
SkaldCharDB.rep = { ["Ironforge"] = 5 }
SkaldAPI.GameFacts = function() return { friendly = 1 } end
ns.CheckGoals()
assert(SkaldCharDB.goals.repFriendly, "the goal was not looked at")
assert(SkaldCharDB.goals.repFriendly.retro and count("goal") == 0, "the first page is a goal")
RES = "ok"`,
});

run('Portuguese: the article of the Stockade, the Excavation Site and the River Paths', {
  pre: `__locale="ptBR"`,
  body: `assert(ns.PlaceArticles("Os portões de %s", "Cárcere de Ventobravo", "%s") == "Os portões do %s")
assert(ns.PlaceArticles("O frio dentro de %s", "Sítio de Escavação: Pantanal", "%s") == "O frio dentro do %s")
assert(ns.PlaceArticles("Meu povo vela por %s", "Sendas do Rio", "%s") == "Meu povo vela pelas %s")
RES = "ok"`,
});

console.log(`SHARD ${ranHere} of ${scenario}`);
if (failed) console.log(`${failed} regression(s) FAILED`);
process.exit(failed ? 1 : 0);
