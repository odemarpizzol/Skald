-- G2: a local, fictional guild chronicle. Only the visibility switch is saved.
-- Contributions, the note, the preview choices and the suggestion preference live in this module's memory.
-- G3 (the end of the file): the first real sharing between two clients, off until /skald chronicle share on.
local _, ns = ...
local L = ns.LOCALES[GetLocale()] or ns.LOCALES.enUS
local UI = L.CHRONICLE
local C = { TAB_ID = "chronicle", T0 = 1794484800, IID = 36, TEX = "Interface\\AddOns\\Skald\\Textures\\skald2\\" }
ns.ChronicleTab = C

-- These encounter numbers identify fixtures only; they are not advertised as client encounter IDs.
C.BOSSES = { 900001, 900002, 900003 }
C.AUTHORS = { "Lucien", "Aelyndra" }
C.MAP, C.MAP_W, C.MAP_H, C.NOTE_VIEW = "map_deadmines", 256, 128, 34   -- the hand-drawn map of the instance (512x256), the note box's visible height
C.MAP_FRAME_EDGE = 241 / 256   -- the outer lower ink rule in map_thumb_frame, before its transparent bottom margin
C.FRAME = { bgFile = "Interface\\Buttons\\WHITE8X8", edgeFile = "Interface\\Buttons\\WHITE8X8", edgeSize = 1 }

function C.Sample()
    local chron = ns.Chronicle
    local store = chron.NewStore()
    local function Contribution(first, second, offset, note, companion)
        return assert(chron.Build({
            { kind = "boss", iid = C.IID, enc = first, t = C.T0 + offset, tries = first == C.BOSSES[2] and 2 or 1 },
            { kind = "boss", iid = C.IID, enc = second, t = C.T0 + offset + 900, tries = second == C.BOSSES[2] and 2 or 1 },
        }, { t0 = C.T0, t1 = C.T0 + 2400, note = note, with = { companion } }))
    end
    local own = Contribution(C.BOSSES[1], C.BOSSES[2], 300, UI.AUTHOR_NOTES[1], C.AUTHORS[2])
    local other = Contribution(C.BOSSES[2], C.BOSSES[3], 1200, UI.AUTHOR_NOTES[2], C.AUTHORS[1])
    assert(chron.Add(store, C.AUTHORS[1], own) == "added")
    assert(chron.Add(store, C.AUTHORS[2], other) == "added")
    return { store = store, chapter = chron.Chapters(store)[1], own = own, authors = { C.AUTHORS[1], C.AUTHORS[2] } }
end

-- Local package metadata declares the optional art actually shipped. Without the declaration the
-- prototype never requests missing textures: it draws empty frames and a plain ink rule instead.
function C.ArtAvailable(name)
    local get = C_AddOns and C_AddOns.GetAddOnMetadata or GetAddOnMetadata
    if type(get) ~= "function" then return false end
    local ok, names = pcall(get, "Skald", "X-Skald-Chronicle-Art")
    if not ok or type(names) ~= "string" then return false end
    for item in names:gmatch("[%a_]+") do if item == name then return true end end
    return false
end

local function BossNames(bosses)
    local names = {}
    for _, boss in ipairs(bosses) do
        for i, id in ipairs(C.BOSSES) do if boss.enc == id then names[#names + 1] = UI.BOSS_NAMES[i]; break end end
    end
    return names
end

local BuildSummary
-- The contents of the Chronicle: on the left your expeditions (newest first) with what became of each, on the right the
-- chapters of the guild's book. A click on an expedition opens it in the preview (to share or keep it); on a chapter,
-- that chapter.
C.SUMMARY_ROWS = 8
BuildSummary = function(outer, refresh)
    local CW, RX = SkaldAPI.CW, SkaldAPI.RIGHT_X
    local body, head, muted = SkaldAPI.C_BODY, SkaldAPI.C_HEAD, SkaldAPI.C_MUTED
    local f = CreateFrame("Frame", nil, outer)
    f:SetAllPoints(outer)
    f:Hide()
    local left = SkaldAPI.PageHeading(f, UI.SUM_MINE, 0)
    local right = SkaldAPI.PageHeading(f, UI.SUM_BOOK, RX)
    left.subtitle:SetText(UI.SUM_MINE_SUB)
    local function Row(x, i)
        local b = CreateFrame("Button", nil, f)
        b:SetPoint("TOPLEFT", x, -58 - (i - 1) * 44)
        b:SetSize(CW, 40)
        b.icon = b:CreateTexture(nil, "ARTWORK")
        b.icon:SetSize(30, 30)
        b.icon:SetPoint("TOPLEFT", 0, -2)
        b.title = b:CreateFontString(nil, "OVERLAY", "SkaldBody")
        b.title:SetPoint("TOPLEFT", 38, -2)
        b.title:SetWidth(CW - 38)
        b.title:SetJustifyH("LEFT")
        b.title:SetWordWrap(false)
        ns.ThemeText(b.title, body[1], body[2], body[3])
        b.meta = b:CreateFontString(nil, "OVERLAY", "SkaldSmall")
        b.meta:SetPoint("TOPLEFT", 38, -21)
        b.meta:SetWidth(CW - 38)
        b.meta:SetJustifyH("LEFT")
        b.meta:SetWordWrap(false)
        ns.ThemeText(b.meta, muted[1], muted[2], muted[3])
        b.line = b:CreateTexture(nil, "ARTWORK")
        b.line:SetPoint("BOTTOMLEFT", 0, 0)
        b.line:SetSize(CW, 1)
        ns.ThemeFill(b.line, muted[1], muted[2], muted[3], 0.3)
        b.glow = b:CreateTexture(nil, "BACKGROUND")
        b.glow:SetAllPoints()
        ns.ThemeFill(b.glow, head[1], head[2], head[3], 0.08)
        b.glow:Hide()
        b:SetScript("OnEnter", function(self) self.glow:Show() end)
        b:SetScript("OnLeave", function(self) self.glow:Hide() end)
        b:SetScript("OnClick", function(self) if self.Go then self.Go(); refresh() end end)
        b:Hide()
        return b
    end
    local mine, chapters = {}, {}
    for i = 1, C.SUMMARY_ROWS do mine[i] = Row(0, i); chapters[i] = Row(RX, i) end
    local function Empty(x)
        local fs = f:CreateFontString(nil, "OVERLAY", "SkaldItalic")
        fs:SetPoint("TOPLEFT", x, -62)
        fs:SetWidth(CW)
        fs:SetJustifyH("LEFT")
        ns.ThemeText(fs, muted[1], muted[2], muted[3])
        return fs
    end
    local mineEmpty, bookEmpty = Empty(0), Empty(RX)
    local ICON = { sent = "chronicle_shared", private = "chronicle_kept" }
    f.Fill = function(v)
        right.subtitle:SetText(v.guild or "")
        for i, b in ipairs(mine) do
            local x = v.expeditions and v.expeditions[i]
            b:SetShown(x ~= nil)
            if x then
                b.title:SetText(x.place)
                b.meta:SetText(x.when .. " · " .. (UI.SUM_STATE[x.state] or UI.SUM_STATE.draft))
                b.icon:SetTexture(C.TEX .. (ICON[x.state] or "chronicle_shared"))
                b.icon:SetDesaturated(ICON[x.state] == nil)
                b.icon:SetAlpha(ICON[x.state] and 1 or 0.45)
                b.Go = function() C.selected = x.key; C.page = math.max(1, x.chapter or 1) end
            end
        end
        for i, b in ipairs(chapters) do
            local ch = v.chapterRows and v.chapterRows[i]
            b:SetShown(ch ~= nil)
            if ch then
                b.title:SetText(ch.place)
                b.meta:SetText(ch.when .. " · " .. (ch.count == 1 and UI.SUM_VOICE_ONE or string.format(UI.SUM_VOICES, ch.count)))
                b.icon:SetTexture(C.TEX .. "guild_crest")
                b.icon:SetDesaturated(false)
                b.icon:SetAlpha(1)
                b.Go = function() C.page = ch.index end
            end
        end
        mineEmpty:SetText((v.expeditions and #v.expeditions > 0) and "" or UI.SUM_MINE_EMPTY)
        bookEmpty:SetText((v.chapterRows and #v.chapterRows > 0) and "" or UI.SUM_BOOK_EMPTY)
    end
    f.mine, f.chapters = mine, chapters
    C.summary = f
    return f
end
local function Build(outer)
    -- Two spreads share the tab: the contents (BuildSummary: your expeditions and the guild's chapters) and the
    -- chapter with your preview (everything below, in a frame of its own so the contents can take its place).
    local panel = CreateFrame("Frame", nil, outer)
    panel:SetAllPoints(outer)
    local CW, RX = SkaldAPI.CW, SkaldAPI.RIGHT_X
    local body, head, muted = SkaldAPI.C_BODY, SkaldAPI.C_HEAD, SkaldAPI.C_MUTED
    local function Text(x, y, width, font, color, height, just, owner)
        local fs = (owner or panel):CreateFontString(nil, "OVERLAY", font or "SkaldBody")
        fs:SetPoint("TOPLEFT", x, y)
        fs:SetWidth(width)
        if height then fs:SetHeight(height) end
        fs:SetJustifyH(just or "LEFT")
        fs:SetJustifyV("TOP")
        fs:SetWordWrap(true)
        color = color or body
        ns.ThemeText(fs, color[1], color[2], color[3])
        return fs
    end
    local function Art(name, x, y, size)
        local frame = CreateFrame("Frame", nil, panel, "BackdropTemplate")
        frame:SetPoint("TOPLEFT", x, y)
        frame:SetSize(size, size)
        frame:SetBackdrop(C.FRAME)
        local tex = frame:CreateTexture(nil, "ARTWORK")
        tex:SetAllPoints()
        ns.ThemeAlpha(tex, 1, 0.95)
        return { frame = frame, texture = tex, name = name }
    end
    local function ShowArt(art)
        local shown = C.ArtAvailable(art.name)
        if shown then art.texture:SetTexture(C.TEX .. "guild_" .. art.name) end
        art.texture:SetShown(shown)
        if shown then
            ns.ThemeBackdrop(art.frame, {0,0,0,0}, {0,0,0,0})
        else
            ns.ThemeBackdrop(art.frame, {0,0,0,0}, {muted[1],muted[2],muted[3],0.7}, "input")
        end
        return shown
    end
    local function StateIcon(x, y)
        local art = Art("state", x, y, 20)
        return art
    end
    -- The decision made on your own expedition, as a stamp at the right of the preview: a book open under a wax seal
    -- (shared with the guild) or shut with its clasp, a quill and a key (kept for yourself). Art by the user, 2026-12-05.
    local DECISION_ART = { sent = "chronicle_shared", private = "chronicle_kept" }
    local decision = panel:CreateTexture(nil, "OVERLAY", nil, 2)
    decision:SetSize(44, 44)
    decision:SetPoint("TOPRIGHT", panel, "TOPLEFT", RX + CW + 2, -170)
    decision:Hide()
    local function ShowDecision(state)
        local art = DECISION_ART[state or ""]
        if art then decision:SetTexture(C.TEX .. art) end
        decision:SetShown(art ~= nil)
    end
    local function ShowState(art, state)
        local index = ({ draft = 0, private = 0, queued = 1, received = 2, sent = 2 })[state]
        local shown = index ~= nil and ShowArt(art)
        if shown then art.texture:SetTexCoord(index / 4, (index + 1) / 4, 0, 1) end
        art.frame:SetShown(index ~= nil)
    end
    -- LEFT PAGE: the chapter, all on the centre line of the page (map as the picture, the crest as a medal on its lower edge).
    -- RIGHT PAGE: the signed memories, then the preview and the choices, all on the left edge of the page.
    local MID = math.floor(CW / 2)
    local leftHeading = SkaldAPI.PageHeading(panel, UI.TITLE, 0)
    local rightHeading = SkaldAPI.PageHeading(panel, UI.MEMORIES, RX)
    local topLabel = leftHeading.subtitle
    topLabel:SetText(UI.DEMO_GUILD .. " · " .. UI.DEMO_LABEL)
    local hero = panel:CreateTexture(nil, "ARTWORK")
    hero:SetSize(C.MAP_W, C.MAP_H)
    hero:SetPoint("TOP", panel, "TOPLEFT", MID, -66)
    hero:SetTexture(C.TEX .. C.MAP)
    ns.ThemeAlpha(hero, 1, 0.85)
    local heroFrame = panel:CreateTexture(nil, "OVERLAY", nil, 1)
    -- The frame reaches further down than the map (its thin rules take the stretch), so the crest sits on the
    -- lower rule below the drawing instead of over it (Dalaran fills its picture down to the edge: seen 2026-12-05).
    local crestSize, titleHeight, metaHeight = 56, 44, 16
    local framePad = (C.MAP_H / 0.88 - C.MAP_H) / 2
    local frameHeight = (framePad + C.MAP_H + crestSize / 2 + 2) / C.MAP_FRAME_EDGE
    heroFrame:SetSize(C.MAP_W / 0.88, frameHeight)
    heroFrame:SetPoint("TOP", hero, "TOP", 0, framePad)
    heroFrame:SetTexture(C.TEX .. "map_thumb_frame")
    ns.ThemeAlpha(heroFrame, 1, 0.9)
    -- Centre the visible medal on the frame's ink rule, accounting for the frame texture's alpha margin.
    -- The title still starts below the whole medal.
    local frameEdge = 66 - framePad + C.MAP_FRAME_EDGE * frameHeight
    local crestTop = frameEdge - crestSize / 2
    local titleTop = crestTop + crestSize + 8
    local metaTop = titleTop + titleHeight + 4
    local crest = Art("crest", MID - crestSize / 2, -crestTop, crestSize)
    local title = Text(0, -titleTop, CW, "SkaldHead2", head, titleHeight, "CENTER")
    title:SetText(UI.CHAPTER_HEADING)
    local meta = Text(0, -metaTop, CW, "SkaldSmall", muted, metaHeight, "CENTER")
    meta:SetText(date(UI.DATE_FORMAT, C.T0) .. " · " .. UI.INSTANCE)
    local ornamentY = -(metaTop + metaHeight + 10)
    local divider = panel:CreateTexture(nil, "ARTWORK")
    ns.ThemeTint(divider, "ornament")
    divider:SetSize(CW, 15)
    divider:SetPoint("TOPLEFT", 0, ornamentY)
    local rule = panel:CreateTexture(nil, "ARTWORK")
    rule:SetPoint("TOPLEFT", 0, ornamentY - 7)
    rule:SetSize(CW, 1)
    ns.ThemeFill(rule, muted[1], muted[2], muted[3], 0.45)
    local bossHead = Text(0, ornamentY - 22, CW, "SkaldSec", head, 18, "CENTER")
    bossHead:SetText(UI.BOSSES)
    local bossLine = Text(0, ornamentY - 42, CW, "SkaldBody", body, 18, "CENTER")
    local synthesis = Text(0, ornamentY - 68, CW, "SkaldItalic", body, 34, "CENTER")

    local notice = rightHeading.subtitle
    notice:SetText(UI.DEMO_NOTICE)
    -- a map the chronicle has no art for: the compass alone in the frame
    local compass = panel:CreateTexture(nil, "ARTWORK")
    compass:SetSize(64, 64)
    compass:SetPoint("CENTER", hero, "CENTER", 0, 0)
    compass:SetTexture(C.TEX .. "map_compass")
    compass:Hide()
    local memories = {}
    for i = 1, 2 do
        local y = -56 - (i - 1) * 54
        memories[i] = {
            seal = Art("quill", RX, y - 1, 28),
            author = Text(RX + 12, y - 34, CW - 12, "SkaldSmall", head, 16),
            state = Text(RX + CW - 150, y + 1, 128, "SkaldSmall", muted, 16, "RIGHT"),
            icon = StateIcon(RX + CW - 20, y),
            note = Text(RX + 12, y, CW - 12, "SkaldItalic", body, 32),
        }
        memories[i].author:SetJustifyH("RIGHT")
        local line = panel:CreateTexture(nil, "ARTWORK")
        line:SetPoint("TOPLEFT", RX, y)
        line:SetSize(1, 48)
        ns.ThemeFill(line, muted[1], muted[2], muted[3], 0.35)
        memories[i].line = line
    end
    -- Each memory is a quotation: the words, the name right under them, a thin rule on the left as tall as both; the
    -- next one starts below. (A fixed grid left the name far under a one-line note, seen on 2026-12-05.)
    local function StackMemories()
        local y = -54   -- two notes of two lines end at -158, above the ornament at -164
        for _, m in ipairs(memories) do
            if m.line:IsShown() then
                local ok, h = pcall(m.note.GetStringHeight, m.note)
                h = (ok and type(h) == "number" and h > 0) and math.min(h, 32) or 16
                m.note:ClearAllPoints(); m.note:SetPoint("TOPLEFT", RX + 12, y); m.note:SetHeight(h)
                m.author:ClearAllPoints(); m.author:SetPoint("TOPLEFT", RX + 12, y - h - 2)
                m.line:ClearAllPoints(); m.line:SetPoint("TOPLEFT", RX, y + 1); m.line:SetHeight(h + 17)
                y = y - h - 24
            end
        end
    end
    -- An unwritten memory is an invitation, never a signed quotation. Reuse the package's art and fonts.
    local emptyMemory = {
        seal = Art("quill", RX, -66, 28),
        title = Text(RX + 44, -60, CW - 44, "SkaldSec", head, 18),
        text = Text(RX + 44, -84, CW - 44, "SkaldItalic", muted, 36),
    }
    emptyMemory.title:SetText(L.EDITORIAL.MEMORY_EMPTY_TITLE)
    local writeMemory = CreateFrame("Button", nil, panel)
    writeMemory:SetPoint("TOPLEFT", RX + 44, -124)
    writeMemory:SetSize(CW - 44, 23)
    writeMemory.text = Text(0, -3, CW - 44, "SkaldBody", head, 18, nil, writeMemory)
    writeMemory.text:SetText(L.EDITORIAL.MEMORY_WRITE)
    writeMemory:SetScript("OnEnter", function() writeMemory.text:SetAlpha(0.7) end)
    writeMemory:SetScript("OnLeave", function() writeMemory.text:SetAlpha(1) end)
    emptyMemory.write = writeMemory
    local function ShowEmptyMemory(shown, authors, canWrite)
        emptyMemory.title:SetShown(shown)
        emptyMemory.text:SetShown(shown)
        emptyMemory.seal.frame:SetShown(shown)
        writeMemory:SetShown(shown and canWrite)
        if not shown then return end
        ShowArt(emptyMemory.seal)
        -- With no declared art, leave the invitation as text rather than an empty icon frame.
        emptyMemory.seal.frame:SetShown(C.ArtAvailable("quill"))
        local text = authors and #authors == 1 and string.format(L.EDITORIAL.MEMORY_EMPTY_AUTHOR, authors[1])
            or L.EDITORIAL.MEMORY_EMPTY_BODY
        emptyMemory.text:SetFontObject("SkaldItalic")
        emptyMemory.text:SetHeight(0)
        emptyMemory.text:SetText(text)
        local ok, height = pcall(emptyMemory.text.GetStringHeight, emptyMemory.text)
        if ok and type(height) == "number" and height > 36 then emptyMemory.text:SetFontObject("SkaldSmall") end
        emptyMemory.text:SetHeight(36)
    end
    local divider2 = panel:CreateTexture(nil, "ARTWORK")
    ns.ThemeTint(divider2, "ornament")
    divider2:SetSize(CW, 15)
    divider2:SetPoint("TOPLEFT", RX, -164)
    local rule2 = panel:CreateTexture(nil, "ARTWORK")
    rule2:SetPoint("TOPLEFT", RX, -171)
    rule2:SetSize(CW, 1)
    ns.ThemeFill(rule2, muted[1], muted[2], muted[3], 0.45)

    local previewHead = Text(RX, -182, CW, "SkaldSec", head, 18)
    previewHead:SetText(UI.PREVIEW)
    local suggested = Text(RX, -214, CW, "SkaldBody", head, 17)
    suggested:SetText(UI.CHAPTER_TITLE)
    suggested:Hide()
    local factsHead = Text(RX, -204, CW, "SkaldSmall", muted, 14)
    factsHead:SetText(UI.FACTS)
    -- Everything that will be sent is written here in full (no "and N more"): up to three lines in the small letter, and
    -- the mouse wheel for a longer list. No scroll bar: the arrow buttons of the game's template sat on the page like
    -- stray badges (seen on 2026-12-05).
    local factsScroll = CreateFrame("ScrollFrame", nil, panel)
    factsScroll:SetPoint("TOPLEFT", RX, -219)
    factsScroll:SetSize(CW, 42)
    local factsChild = CreateFrame("Frame", nil, factsScroll)
    factsChild:SetSize(CW, 42)
    factsScroll:SetScrollChild(factsChild)
    local facts = Text(0, 0, CW, "SkaldBody", body, nil, nil, factsChild)
    local function SetFacts(text)
        local changed = facts:GetText() ~= text
        facts:SetFontObject("SkaldBody")
        facts:SetHeight(0)
        facts:SetText(text or "")
        local ok, h = pcall(facts.GetStringHeight, facts)
        if ok and type(h) == "number" and h > 38 then
            facts:SetFontObject("SkaldSmall")
            ok, h = pcall(facts.GetStringHeight, facts)
        end
        h = (ok and type(h) == "number") and math.max(42, h) or 42
        facts:SetHeight(h)
        factsChild:SetHeight(h)
        if changed then factsScroll:SetVerticalScroll(0) end
    end
    factsScroll:EnableMouseWheel(true)
    factsScroll:SetScript("OnMouseWheel", function(self, delta)
        self:SetVerticalScroll(math.max(0, math.min(self:GetVerticalScrollRange(), self:GetVerticalScroll() - delta * 14)))
    end)
    local namesHead = Text(RX, -264, CW, "SkaldSmall", muted, 14)
    namesHead:SetText(UI.NAMES)
    local names = Text(RX, -279, CW, "SkaldBody", body, 17)
    local noteFrame = CreateFrame("Frame", nil, panel, "BackdropTemplate")
    noteFrame:SetPoint("TOPLEFT", RX, -300)
    noteFrame:SetSize(CW, 44)
    noteFrame:SetBackdrop(C.FRAME)
    ns.ThemeBackdrop(noteFrame, {0.62,0.48,0.28,0.16}, {0.45,0.30,0.14,0.75}, "input")
    local placeholder = noteFrame:CreateFontString(nil, "OVERLAY", "SkaldItalic")
    placeholder:SetPoint("TOPLEFT", 7, -6)
    placeholder:SetWidth(CW - 14)
    placeholder:SetJustifyH("LEFT")
    ns.ThemeText(placeholder, muted[1], muted[2], muted[3])
    placeholder:SetText(UI.NOTE_PLACEHOLDER)
    local scroll = CreateFrame("ScrollFrame", nil, noteFrame)
    scroll:SetPoint("TOPLEFT", 7, -5)
    scroll:SetPoint("BOTTOMRIGHT", -7, 5)
    scroll:EnableMouseWheel(true)
    scroll:SetScript("OnMouseWheel", function(self, delta)
        self:SetVerticalScroll(math.max(0, math.min(self:GetVerticalScrollRange(), self:GetVerticalScroll() - delta * 20)))
    end)
    local note = CreateFrame("EditBox", nil, scroll)
    note:SetSize(CW - 14, C.NOTE_VIEW)
    note:SetMultiLine(true)
    note:SetAutoFocus(false)
    note:SetFontObject("SkaldBody")
    note:SetMaxLetters(ns.Chronicle.MAX_NOTE)
    writeMemory:SetScript("OnClick", function() note:SetFocus() end)
    ns.ThemeText(note, body[1],body[2],body[3])
    scroll:SetScrollChild(note)
    local meter = panel:CreateFontString(nil, "OVERLAY", "SkaldBody")
    meter:SetWidth(CW - 14)
    meter:SetWordWrap(true)
    meter:Hide()
    local privacy = Text(RX, -380, CW, "SkaldSmall", body, 14)
    privacy:SetText(UI.PRIVACY)
    local status = Text(RX + 26, -396, 120, "SkaldSmall", head, 16)
    local stateIcon = StateIcon(RX, -395)
    local feedback = Text(RX + 150, -396, CW - 150, "SkaldSmall", muted, 16, "RIGHT")
    local refresh, editing = nil, false
    local function CommitNote()
        if not C.state then return end
        local clean = ns.Chronicle.CleanText(note:GetText() or "", ns.Chronicle.MAX_NOTE) or ""
        C.state.note = clean
        editing = true
        note:SetText(clean)
        editing = false
    end
    note:SetScript("OnTextChanged", function(self)
        placeholder:SetShown((self:GetText() or "") == "")
        meter:SetText((self:GetText() or ""):gsub("|", "||"))
        local ok, height = pcall(meter.GetStringHeight, meter)
        if ok and type(height) == "number" then self:SetHeight(math.max(C.NOTE_VIEW, height + 8)) end
        if C.state and not editing then C.state.note = ns.Chronicle.CleanText(self:GetText() or "", ns.Chronicle.MAX_NOTE) or "" end
    end)
    note:SetScript("OnCursorChanged", function(_, _, y, _, height)
        if type(y) ~= "number" or type(height) ~= "number" then return end
        local top, current = -y, scroll:GetVerticalScroll()
        if top < current then scroll:SetVerticalScroll(math.max(0, top))
        elseif top + height > current + C.NOTE_VIEW then scroll:SetVerticalScroll(math.max(0, top + height - C.NOTE_VIEW)) end
    end)
    note:SetScript("OnEditFocusLost", CommitNote)
    note:SetScript("OnEscapePressed", function(self) CommitNote(); self:ClearFocus() end)
    local actions = {}
    local function Action(key, caption, x, width, state, style)
        local button = SkaldAPI.MakeButton(panel, width, 25, caption, style)
        button:SetPoint("TOPLEFT", RX + x, -350)
        button:SetScript("OnClick", function()
            if not C.state then return end
            CommitNote()
            note:ClearFocus()
            if C.demo then
                C.state.status = state
                C.state.feedback = UI.NOT_SENT
            else
                C.state.feedback = C.LiveAction(key, C.state.note)
            end
            refresh()
        end)
        actions[key] = button
    end
    local first, second = math.floor(CW * 0.31), math.floor(CW * 0.40)
    Action("share", UI.SHARE, 0, first, "queued", "gold")
    Action("private", UI.PRIVATE, first + 4, second, "private", "seg")
    Action("dismiss", UI.DISMISS, first + second + 8, CW - first - second - 8, "dismissed", "seg")
    local optOut = SkaldAPI.MakeCheck(panel, UI.SUGGESTIONS_OFF,
        function() return C.state and C.state.suppressSuggestions end,
        function(on) if C.state then C.state.suppressSuggestions = on end end, nil, nil, CW)
    optOut:SetPoint("TOPLEFT", RX, -414)

    local function StateLabel(state)
        return UI["STATUS_" .. state:upper()] or UI.STATUS_DRAFT
    end
    local function FitText(fs, text, font, height)
        fs:SetFontObject(font)
        fs:SetHeight(0)
        fs:SetText(text)
        local ok, measured = pcall(fs.GetStringHeight, fs)
        if ok and type(measured) == "number" and measured > height then fs:SetFontObject("SkaldSmall") end
        fs:SetHeight(height)
    end
    local function DemoRefresh()
        if not C.state or not C.state.data then return end
        -- what the live book may have changed
        topLabel:SetText(UI.DEMO_GUILD .. " · " .. UI.DEMO_LABEL)
        notice:SetText(UI.DEMO_NOTICE)
        ShowEmptyMemory(false)
        title:SetText(UI.CHAPTER_HEADING)
        meta:SetText(date(UI.DATE_FORMAT, C.T0) .. " · " .. UI.INSTANCE)
        suggested:SetText(UI.CHAPTER_TITLE)
        hero:SetTexture(C.TEX .. C.MAP)
        for _, region in ipairs({ hero, heroFrame, crest.frame, bossHead, bossLine, previewHead, factsHead, factsScroll, facts, namesHead, names,
            noteFrame, status, feedback, optOut, privacy }) do region:Show() end
        suggested:Hide()
        compass:Hide()
        for _, b in pairs(actions) do b:Show() end
        local data = C.state.data
        local chapter = data.chapter
        local bosses = BossNames(chapter.bosses)
        bossLine:SetFontObject("SkaldBody"); bossLine:SetHeight(18)
        bossLine:SetText(table.concat(bosses, " · "))
        synthesis:ClearAllPoints(); synthesis:SetPoint("TOPLEFT", 0, ornamentY - 68)
        FitText(synthesis, string.format(UI.SYNTHESIS, chapter.count, #chapter.bosses), "SkaldItalic", 34)
        ShowArt(crest)
        local withDivider = C.ArtAvailable("divider")
        if withDivider then divider:SetTexture(C.TEX .. "guild_divider") end
        if withDivider then divider2:SetTexture(C.TEX .. "guild_divider") end
        divider:SetShown(withDivider)
        divider2:SetShown(withDivider)
        rule:SetShown(not withDivider)
        rule2:SetShown(not withDivider)
        ns.ThemeAlpha(divider, 0.9, 1)
        ns.ThemeAlpha(divider2, 0.9, 1)
        for i, memory in ipairs(memories) do
            local signed = chapter.notes[i]
            memory.author:SetText("— " .. signed.by)
            FitText(memory.note, signed.text, "SkaldItalic", 32)
            memory.note:Show(); memory.author:Show()
            ns.ThemeText(memory.note, body[1], body[2], body[3])
            local state = signed.by == C.AUTHORS[1] and C.state.status or "received"
            memory.state:SetText(StateLabel(state))
            ShowArt(memory.seal)
            ShowState(memory.icon, state)
            memory.seal.frame:Hide(); memory.icon.frame:Hide(); memory.state:Hide()
            memory.line:Show()
        end
        StackMemories()
        local when = date(UI.DATE_FORMAT, data.own.t0) .. " · " .. date("%H:%M", data.own.t0) .. "–" .. date("%H:%M", data.own.t1)
        SetFacts(string.format(UI.FACTS_BODY, UI.INSTANCE, when, table.concat(BossNames(data.own.bosses), ", ")))
        names:SetText(string.format(UI.NAMES_BODY, data.authors[1], data.authors[2]))
        status:SetText(StateLabel(C.state.status))
        ShowState(stateIcon, C.state.status)
        ShowDecision(C.state.status)
        feedback:SetText(C.state.feedback or UI.NOT_SENT)
        if (note:GetText() or "") ~= C.state.note then editing = true; note:SetText(C.state.note); editing = false end
        placeholder:SetShown((note:GetText() or "") == "")
        optOut.Sync()
    end
    -- the live book: the chapters of the guild (SkaldDB.chronicle[guild]) on the left, the memories and your own contribution
    -- on the right; built by C.LiveView, nothing is invented
    local function LiveRefresh()
        if not C.state or C.state.data then C.state = { note = "", live = true } end
        local v = C.LiveView()
        topLabel:SetText(v.count > 0 and (v.guild .. " · " .. string.format(UI.LIVE_LABEL, v.index, v.count)) or v.guild)
        notice:SetText(L.EDITORIAL.MEMORIES)
        FitText(title, v.heading, "SkaldHead2", 44)
        meta:SetText(v.meta or "")
        hero:SetShown(v.map ~= nil)
        if v.map then hero:SetTexture(C.TEX .. v.map) end
        heroFrame:SetShown(not v.empty)
        compass:SetShown(not v.empty and v.map == nil)
        crest.frame:SetShown(not v.empty)
        if not v.empty then ShowArt(crest) end
        bossHead:SetShown(not v.empty)
        -- many bosses take two lines (seen with seven in Dalaran on 2026-12-05): the synthesis goes down to make room
        local list = table.concat(v.bosses or {}, " · ")
        bossLine:SetFontObject("SkaldBody"); bossLine:SetHeight(0); bossLine:SetText(list)
        local okH, h = pcall(bossLine.GetStringHeight, bossLine)
        local two = okH and type(h) == "number" and h > 20
        if two then FitText(bossLine, list, "SkaldBody", 36) else bossLine:SetHeight(18) end
        synthesis:ClearAllPoints(); synthesis:SetPoint("TOPLEFT", 0, ornamentY - (two and 86 or 68))
        FitText(synthesis, v.synthesis or "", "SkaldItalic", 34)
        local withDivider = C.ArtAvailable("divider")
        if withDivider then divider:SetTexture(C.TEX .. "guild_divider"); divider2:SetTexture(C.TEX .. "guild_divider") end
        divider:SetShown(withDivider); divider2:SetShown(withDivider)
        rule:SetShown(not withDivider); rule2:SetShown(not withDivider)
        for i, memory in ipairs(memories) do
            local m = v.memories and v.memories[i]
            memory.author:SetText(m and ("— " .. m.by) or "")
            FitText(memory.note, m and m.text or "", "SkaldItalic", 32)
            memory.state:SetText(m and StateLabel(m.state) or "")
            memory.seal.frame:SetShown(m ~= nil)
            if m then ShowArt(memory.seal); ShowState(memory.icon, m.state) else memory.icon.frame:Hide() end
            memory.seal.frame:Hide(); memory.icon.frame:Hide(); memory.state:Hide()
            memory.line:SetShown(m ~= nil)
            memory.note:SetShown(m ~= nil); memory.author:SetShown(m ~= nil)
            ns.ThemeText(memory.note, body[1], body[2], body[3])
        end
        StackMemories()
        local own = v.own
        ShowEmptyMemory(not v.memories or #v.memories == 0, v.memoryAuthors, own ~= nil)
        for _, region in ipairs({ factsHead, factsScroll, facts, namesHead, names, noteFrame, status }) do region:SetShown(own ~= nil) end
        suggested:Hide()
        for _, b in pairs(actions) do b:SetShown(own ~= nil and v.ownState ~= "queued") end
        optOut:Hide()
        previewHead:Show()
        if own then
            suggested:SetText(v.ownTitle)
            SetFacts(v.ownFacts)
            names:SetText(v.ownNames)
            status:SetText(StateLabel(v.ownState))
            ShowState(stateIcon, v.ownState)
            ShowDecision(v.ownState)
        else
            stateIcon.frame:Hide()
            ShowDecision(nil)
        end
        feedback:SetText(C.state.feedback or (own and "" or UI.LIVE_NO_OWN))
        feedback:SetShown(true)
        if (note:GetText() or "") ~= (C.state.note or "") then editing = true; note:SetText(C.state.note or ""); editing = false end
        placeholder:SetShown((note:GetText() or "") == "")
    end
    local summary = BuildSummary(outer, function() refresh() end)
    refresh = function()
        local contents = not C.demo and (C.page or 0) == 0
        if C.demo then DemoRefresh() else LiveRefresh() end
        panel:SetShown(not contents)
        summary:SetShown(contents)
        if contents then summary.Fill(C.LiveView()) end
    end
    panel.crest, panel.memories, panel.noteBox, panel.actions = crest, memories, note, actions
    panel.status, panel.feedback, panel.optOut, panel.facts, panel.noteFrame = status, feedback, optOut, facts, noteFrame
    panel.notePlaceholder = placeholder
    panel.emptyMemory = emptyMemory
    panel.privacy, panel.factsHead, panel.factsScroll, panel.names = privacy, factsHead, factsScroll, names
    C.panel, C.Refresh = panel, refresh
    ns.ThemeWatch(panel, function() refresh() end)
    note:SetText(C.state and C.state.note or "")
    refresh()
    -- the corners of the book turn the chapters of the live book
    local pager = {
        Turn = function(delta) C.page = math.max(0, (C.page or 0) + delta); refresh() end,
        CanPrev = function() return not C.demo and (C.page or 0) > 0 end,
        CanNext = function() return not C.demo and (C.page or 0) < math.max(1, C.chapterCount or 0) end,
    }
    return refresh, pager
end

function C.Wanted()
    if C.demo then return true end
    return (C.NetOn() and C.GuildName and C.GuildName()) and true or false
end
-- at the login and whenever sharing or the demo changes: the tab is there while it is wanted
function C.Ensure()
    if C.NetStart then pcall(C.NetStart) end
    if not (SkaldAPI and SkaldAPI.AddTab) then return end
    if C.Wanted() then
        SkaldAPI.AddTab(C.TAB_ID, UI.TAB, Build)
        SkaldAPI.SetTabShown(C.TAB_ID, true)
        C.tabShown = true
        if C.Refresh then pcall(C.Refresh) end
        if C_Timer and C_Timer.After then C_Timer.After(10, function() pcall(C.CheckNew) end) end   -- after the login settles
    else
        C.tabShown = nil
        if SkaldAPI.SetTabShown then SkaldAPI.SetTabShown(C.TAB_ID, false) end
    end
end
function C.Command(arg)
    arg = tostring(arg or ""):lower()
    if arg == "demo" then
        C.state = { data = C.Sample(), note = "", status = "draft", suppressSuggestions = false }
        C.demo = true
        if SkaldDB then SkaldDB.chronicleTab = true end
        SkaldAPI.AddTab(C.TAB_ID, UI.TAB, Build)
        SkaldAPI.SetTabShown(C.TAB_ID, true)
        if C.Refresh then C.Refresh() end
        if SkaldAPI.OpenSection then SkaldAPI.OpenSection(C.TAB_ID) end
        return { UI.DEMO_ON }
    elseif arg == "off" then
        C.demo, C.state = nil, nil
        if SkaldDB then SkaldDB.chronicleTab = false end
        C.Ensure()   -- the live book stays when sharing is on
        return { UI.DEMO_OFF }
    end
    return { UI.USAGE }
end

-- Sharing is on by default (asked for on 2026-12-05): the guild is heard and the tab shows for anyone in a guild;
-- nothing is ever sent without a click on Share (or /skald chronicle send). /skald chronicle share off keeps false.
function C.NetOn()
    return SkaldDB ~= nil and SkaldDB.chronicleNet ~= false
end

-- G3: two clients send and keep a real contribution. Off until the player turns it on (/skald chronicle share on, kept in
-- SkaldDB.chronicleNet); then a Comms (Comms.lua) hears the guild and /skald chronicle send queues one contribution: the
-- newest dungeon of the diary whose boss pages carry ids, or, without one, a test contribution marked as such. The book of the
-- guild is SkaldDB.chronicle[<guild name>] (a Chronicle store, account-wide: every character of the guild reads the same; not
-- in /skald backup yet). Only the guild channel fills it; a contribution heard on a group channel is logged, not kept. Every
-- send, drop and arrival is logged in SkaldDB.chronicleLog (at most C.NET_LOG_MAX) to be read from the saved file. Nothing of
-- this writes a page of the diary, and the chapter in the tab is still the demo.
C.NET_LOG_MAX, C.NET_PUMP = 30, 0.5
C.NET_PREFIX = "SKALD1"
local function NetSafe(v) if _G.issecretvalue and issecretvalue(v) then return nil end return v end
local function NetSay(msg) print("|cffffd100Skald|r: " .. msg) end
function C.GuildName()
    if not (IsInGuild and IsInGuild()) or not GetGuildInfo then return nil end
    local ok, name = pcall(GetGuildInfo, "player")
    name = ok and NetSafe(name) or nil
    if type(name) ~= "string" or name == "" then return nil end
    return name
end
function C.Book(create)
    local guild = C.GuildName()
    if not guild or not SkaldDB then return nil, guild end
    if type(SkaldDB.chronicle) ~= "table" then SkaldDB.chronicle = {} end
    local store = SkaldDB.chronicle[guild]
    if type(store) ~= "table" and create then store = ns.Chronicle.NewStore(); SkaldDB.chronicle[guild] = store end
    return store, guild
end
local function NetContext()
    local okI, inside, kind = pcall(IsInInstance)
    local fight = InCombatLockdown and InCombatLockdown() and "yes" or "no"
    local boss = (ns.encounter and not ns.encounter.ended) and "yes" or "no"
    return string.format("inst=%s combat=%s boss=%s", (okI and inside) and tostring(kind) or "no", fight, boss)
end
local function NetLog(line)
    if not SkaldDB then return end
    local log = type(SkaldDB.chronicleLog) == "table" and SkaldDB.chronicleLog or {}
    SkaldDB.chronicleLog = log
    log[#log + 1] = { t = time(), line = date("%H:%M:%S", time()) .. " " .. line .. " | " .. NetContext() }
    while #log > C.NET_LOG_MAX do table.remove(log, 1) end
end
local function RealMe()
    local ok, name = pcall(UnitName, "player")
    return ok and NetSafe(name) or nil
end
-- While an echo test waits (/skald chronicle send echo), Comms is told no name, so the copy of our own message that the guild
-- channel sends back is not dropped as ours; it goes to a test book (SkaldDB.chronicleEcho), never to the guild's.
C.ECHO_WAIT = 300
local function Echoing() return C.echoUntil and (GetTime and GetTime() or time()) < C.echoUntil end
local function Me()
    if Echoing() then return nil end
    return RealMe()
end

-- the contribution to send: the newest dungeon of the diary (its boss pages with ids, within four hours of the newest), else a test
-- The expeditions of the diary, newest first: the boss pages of one instance within four hours of each other are one.
-- Each carries its key (iid:t0, as C.OwnKey) and its pages, oldest first.
C.EXPEDITIONS_MAX = 30
function C.Expeditions()
    local entries = SkaldCharDB and SkaldCharDB.entries or {}
    local list = {}
    for i = #entries, 1, -1 do
        local e = entries[i]
        if type(e) == "table" and e.kind == "boss" and type(e.enc) == "number" and type(e.iid) == "number" and type(e.t) == "number" then
            local home
            for _, x in ipairs(list) do
                if x.iid == e.iid and math.abs(x.newest - e.t) <= 4 * 3600 then home = x; break end
            end
            if not home then
                if #list >= C.EXPEDITIONS_MAX then break end
                home = { iid = e.iid, newest = e.t, pages = {} }
                list[#list + 1] = home
            end
            table.insert(home.pages, 1, e)
        end
    end
    for _, x in ipairs(list) do
        local c = ns.Chronicle.Build(x.pages, { rev = 1 })
        x.key = c and C.OwnKey(c) or (x.iid .. ":" .. x.newest)
        x.t0, x.t1 = c and c.t0 or x.newest, c and c.t1 or x.newest
    end
    return list
end
function C.Contribution(rev, note)
    local chron = ns.Chronicle
    -- the expedition chosen in the contents (C.selected), else the newest
    local list = C.Expeditions()
    local pick = list[1]
    for _, x in ipairs(list) do if C.selected and x.key == C.selected then pick = x end end
    if pick then
        local c = chron.Build(pick.pages, { rev = rev, note = note })
        if c then return c, false end
    end
    local hour = math.floor(time() / 3600) * 3600   -- the same hour, the same adventure: a second send is a copy, not a new one
    return chron.Build({ { kind = "boss", iid = C.IID, enc = C.BOSSES[1], t = hour, tries = 1 } },
        { rev = rev, t0 = hour, t1 = hour, note = UI.NET_TEST_NOTE }), true
end

local function Word(res)
    if res == "added" then return UI.NET_ADDED elseif res == "replaced" then return UI.NET_REPLACED
    elseif res == "stale" then return UI.NET_STALE end
    return string.format(UI.NET_REFUSED, tostring(res))
end
function C.OnMessage(kind, value, sender, channel, id)
    channel = tostring(channel or "?")
    local mine = RealMe()
    if mine and ns.Comms.SameName(sender, mine) then
        if type(SkaldDB.chronicleEcho) ~= "table" then SkaldDB.chronicleEcho = ns.Chronicle.NewStore() end
        local res = ns.Chronicle.Receive(SkaldDB.chronicleEcho, kind, value, sender)
        NetLog(string.format("echo %s %s on %s: %s", tostring(kind), tostring(id), channel, tostring(res)))
        NetSay(string.format(UI.NET_ECHO, channel, Word(res)))
        return
    end
    if channel ~= "GUILD" then
        NetLog(string.format("heard %s %s from %s on %s: not kept", tostring(kind), tostring(id), tostring(sender), channel))
        NetSay(string.format(UI.NET_NOT_KEPT, tostring(sender), channel))
        return
    end
    local store = C.Book(true)
    if not store then NetLog("heard " .. tostring(id) .. " from " .. tostring(sender) .. ": no guild"); return end
    local res = ns.Chronicle.Receive(store, kind, value, sender)
    NetLog(string.format("heard %s %s from %s on %s: %s", tostring(kind), tostring(id), tostring(sender), channel, tostring(res)))
    NetSay(string.format(UI.NET_HEARD, tostring(sender), Word(res)))
    if C.Refresh and not C.demo then pcall(C.Refresh) end
    if (res == "added" or res == "replaced") and ns.CheckGoals then pcall(ns.CheckGoals) end   -- a new chapter, a new voice
end

local netFrame
local function Pump()
    C.pumping = false
    local comms = C.comms
    if not comms then return end
    pcall(comms.Pump, comms)
    if comms:Waiting() > 0 and C_Timer and C_Timer.After then
        C.pumping = true
        C_Timer.After(C.NET_PUMP, Pump)
    end
end
local function Kick()
    if C.comms and not C.pumping then Pump() end
end
function C.NetStart()
    if C.comms or not C.NetOn() or not ns.Comms then return end
    local api = C_ChatInfo or {}
    local send = api.SendAddonMessage or SendAddonMessage
    if not send then return end
    local comms = ns.Comms.New({ send = send, now = GetTime or function() return time() end, me = Me, prefix = C.NET_PREFIX,
        kinds = { chron = true }, safe = NetSafe, onMessage = C.OnMessage })
    comms.onSent = function(kind, id)
        NetLog("sent " .. tostring(kind) .. " " .. tostring(id))
        NetSay(UI.NET_SENT)
        local p = C.pending and C.pending[id]
        if p then
            C.pending[id] = nil
            C.SetOwnState(p.key, "sent")
            C.CountShared(p.key, p.note)
            if C.Refresh then pcall(C.Refresh) end
        end
    end
    comms.onDrop = function(kind, id, why)
        NetLog("dropped " .. tostring(kind) .. " " .. tostring(id) .. ": " .. tostring(why))
        NetSay(string.format(UI.NET_DROPPED, tostring(why)))
    end
    C.comms = comms
    ns.CommsLive = comms   -- Skald.lua hands every SKALD1 message it hears to it
    if not netFrame and CreateFrame then
        netFrame = CreateFrame("Frame")
        -- the game may have lifted a lock on addon messages: after a fight, a boss, a loading screen
        netFrame:SetScript("OnEvent", function(self, event)
            if event == "PLAYER_GUILD_UPDATE" or event == "GUILD_ROSTER_UPDATE" then
                -- the guild comes a few seconds after the login (seen in Forever on 2026-12-04: no tab at the login)
                if not C.tabShown and C.Wanted() then pcall(C.Ensure) end
                if C.tabShown then pcall(self.UnregisterEvent, self, "GUILD_ROSTER_UPDATE") end
                return
            end
            if C.comms then pcall(C.comms.Resume, C.comms); Kick() end
            if event == "LOADING_SCREEN_DISABLED" or event == "PLAYER_REGEN_ENABLED" then pcall(C.CheckNew) end
        end)
    end
    if netFrame then
        for _, ev in ipairs({ "PLAYER_REGEN_ENABLED", "ENCOUNTER_END", "LOADING_SCREEN_DISABLED", "PLAYER_GUILD_UPDATE", "GUILD_ROSTER_UPDATE" }) do
            pcall(netFrame.RegisterEvent, netFrame, ev)
        end
    end
end
function C.NetStop()
    if ns.CommsLive == C.comms then ns.CommsLive = nil end
    C.comms = nil
    if netFrame then netFrame:UnregisterAllEvents() end
end

function C.NetSend(arg, note)
    if not C.NetOn() then return { UI.NET_NEED_ON } end
    C.NetStart()
    if not C.comms then return { UI.NET_NO_SEND } end
    local guild = C.GuildName()
    if not guild then return { UI.NET_NO_GUILD } end
    local echo = arg == "echo" or arg == "echo new"
    if echo then C.echoUntil = (GetTime and GetTime() or time()) + C.ECHO_WAIT end
    if arg == "new" or arg == "echo new" then SkaldDB.chronicleRev = (tonumber(SkaldDB.chronicleRev) or 1) + 1 end
    local rev = tonumber(SkaldDB.chronicleRev) or 1
    local c, test = C.Contribution(rev, note)
    if not c then return { string.format(UI.NET_DROPPED, "no contribution") } end
    local channel = "GUILD"
    if arg == "party" then
        if IsInGroup and IsInGroup(_G.LE_PARTY_CATEGORY_INSTANCE or 2) then channel = "INSTANCE_CHAT"
        elseif IsInRaid and IsInRaid() then channel = "RAID"
        elseif IsInGroup and IsInGroup() then channel = "PARTY"
        else return { UI.NET_NO_GROUP } end
    end
    local id, why = C.comms:Send("chron", c, channel)
    if not id then return { string.format(UI.NET_DROPPED, tostring(why)) } end
    local store = C.Book(true)
    if store and channel == "GUILD" and not echo then ns.Chronicle.Add(store, Me() or "?", c) end   -- the author's own book has it too
    NetLog(string.format("queued chron %s on %s rev %d%s %s", id, channel, rev, echo and " echo" or "", test and "test" or ("iid " .. tostring(c.iid) .. " bosses " .. #c.bosses)))
    C.pending = C.pending or {}
    C.pending[id] = (not test and not echo and channel == "GUILD") and { key = C.OwnKey(c), note = (c.note or "") ~= "" } or nil
    local said = string.format(UI.NET_QUEUED, channel, test and UI.NET_TEST or string.format(UI.NET_FROM_DIARY, #c.bosses), rev)
    NetSay(said)   -- before the send: a message the game takes at once says "sent" right after
    Kick()
    return {}, said, true
end

function C.NetStatus()
    local store, guild = C.Book(false)
    local n, chapters = 0, 0
    if store then
        for _ in pairs(store.contribs or {}) do n = n + 1 end
        chapters = #ns.Chronicle.Chapters(store)
    end
    local on = C.NetOn()
    local lines = { string.format(UI.NET_STATUS, on and UI.NET_WORD_ON or UI.NET_WORD_OFF, guild or "-", n, chapters) }
    local s = C.comms and C.comms.stats
    if s then
        lines[#lines + 1] = string.format(UI.NET_STATS, s.sent, s.delivered, s.dup, s.held, s.dropped, C.comms:Waiting())
    end
    local echoStore = SkaldDB and SkaldDB.chronicleEcho
    if type(echoStore) == "table" then
        local e = 0
        for _ in pairs(echoStore.contribs or {}) do e = e + 1 end
        lines[#lines + 1] = string.format(UI.NET_ECHO_KEPT, e)
    end
    local log = SkaldDB and SkaldDB.chronicleLog or {}
    for i = math.max(1, #log - 4), #log do lines[#lines + 1] = log[i].line end
    return lines
end

function C.NetCommand(rest)
    rest = tostring(rest or ""):lower():gsub("%s+", " "):gsub("^ ", ""):gsub(" $", "")
    if rest == "share on" then
        SkaldDB.chronicleNet = true
        C.Ensure()
        return { UI.NET_ON }
    elseif rest == "echo clear" then
        SkaldDB.chronicleEcho = nil
        return { UI.NET_ECHO_CLEARED }
    elseif rest == "share off" then
        SkaldDB.chronicleNet = false   -- off is kept; nil means the default, on
        C.NetStop()
        C.Ensure()
        return { UI.NET_OFF }
    elseif rest == "send" or rest:match("^send ") then
        return C.NetSend(rest:match("^send (.+)$"))
    elseif rest == "status" then
        return C.NetStatus()
    end
    return { UI.USAGE }
end

-- G4: the live book in the tab. -------------------------------------------------------------------------------------------
-- The state of your own contribution (draft, queued, sent, private, dismissed) by instance and start, in SkaldDB.chronicleMine.
C.MINE_MAX = 60
function C.OwnKey(c) return tostring(c.iid) .. ":" .. tostring(c.t0) end
-- What the feats of the Chronicle read (Goals.lua): the expeditions this character shared (each once, whatever the
-- revisions; kept in stats.chronShared, by iid:t0, true or "n" with a memory written), and the guild's book as it is
-- now: its chapters (the test contribution is not one) and the most voices one chapter holds.
function C.CountShared(key, withNote)
    local db = SkaldCharDB
    if not db or not key then return end
    db.stats = db.stats or {}
    db.stats.chronShared = type(db.stats.chronShared) == "table" and db.stats.chronShared or {}
    local was = db.stats.chronShared[key]
    db.stats.chronShared[key] = (withNote or was == "n") and "n" or true
    if ns.CheckGoals then pcall(ns.CheckGoals) end
end
function C.RealChapters(store)
    local real = ns.Chronicle.NewStore()
    for k, c in pairs(store and store.contribs or {}) do
        local test = true
        for _, b in ipairs(c.bosses or {}) do if (b.enc or 0) < 900000 then test = false end end
        if not test then real.contribs[k] = c; real.order[#real.order + 1] = k end
    end
    return ns.Chronicle.Chapters(real)
end
function C.GoalFacts()
    local f = { chronShared = 0, chronNotes = 0, chronChapters = 0, chronVoices = 0 }
    local shared = SkaldCharDB and SkaldCharDB.stats and SkaldCharDB.stats.chronShared
    for _, v in pairs(type(shared) == "table" and shared or {}) do
        f.chronShared = f.chronShared + 1
        if v == "n" then f.chronNotes = f.chronNotes + 1 end
    end
    local ok, chapters = pcall(C.RealChapters, C.Book(false))
    if ok and type(chapters) == "table" then
        f.chronChapters = #chapters
        for _, ch in ipairs(chapters) do f.chronVoices = math.max(f.chronVoices, #(ch.authors or {})) end
    end
    return f
end

-- A notice when the diary holds an expedition not yet shared, kept nor dismissed: once for each, after the dungeon
-- (out of the instance and out of combat), only in a guild with sharing on. A click opens the Chronicle.
C.NOTED_MAX = 60
function C.CheckNew()
    if not C.NetOn() or not (C.GuildName and C.GuildName()) then return end
    local okI, inInstance = pcall(IsInInstance)
    if okI and inInstance then return end
    if InCombatLockdown and InCombatLockdown() then return end
    local newest = C.Expeditions()[1]
    if not newest then return end
    local key = newest.key
    if C.OwnState(key) ~= "draft" then return end
    if type(SkaldDB.chronicleNoted) ~= "table" then SkaldDB.chronicleNoted = {} end
    local noted = SkaldDB.chronicleNoted
    if noted[key] then return end
    noted[key] = time()
    local n, oldest, at = 0, nil, nil
    for k, t in pairs(noted) do
        n = n + 1
        if type(t) ~= "number" or not at or t < at then oldest, at = k, tonumber(t) or 0 end
    end
    if n > C.NOTED_MAX and oldest then noted[oldest] = nil end
    if SkaldDB.toast == false or not ns.ShowNotice then return end
    C.selected, C.page = key, 1   -- the tab opens on it, ready to share or keep
    if C.Refresh then pcall(C.Refresh) end
    ns.ShowNotice(UI.NEW_TITLE, string.format(UI.NEW_BODY, C.InstanceName(newest.iid)), 3, nil,
        { kind = "dungeon", tier = 3, section = C.TAB_ID })
end

function C.OwnState(key)
    local mine = SkaldDB and SkaldDB.chronicleMine
    return type(mine) == "table" and mine[key] or "draft"
end
function C.SetOwnState(key, state)
    if not SkaldDB then return end
    if type(SkaldDB.chronicleMine) ~= "table" then SkaldDB.chronicleMine = {} end
    local mine = SkaldDB.chronicleMine
    mine[key] = state
    local n = 0
    for _ in pairs(mine) do n = n + 1 end
    if n > C.MINE_MAX then   -- the oldest adventure goes first (the key ends with its start)
        local oldest, at
        for k in pairs(mine) do
            local t = tonumber(k:match(":(%d+)$")) or 0
            if not at or t < at then oldest, at = k, t end
        end
        if oldest then mine[oldest] = nil end
    end
end

-- The name of an instance: the client's own, else what a page of the diary called it, else its number.
function C.InstanceName(iid)
    if GetRealZoneText then
        local ok, name = pcall(GetRealZoneText, iid)
        name = ok and NetSafe(name) or nil
        if type(name) == "string" and name ~= "" then return name end
    end
    local entries = SkaldCharDB and SkaldCharDB.entries or {}
    for i = #entries, 1, -1 do
        local e = entries[i]
        if type(e) == "table" and e.kind == "dungeon" and e.iid == iid and type(e.arg) == "string" then return e.arg end
    end
    return "#" .. tostring(iid)
end
-- The name of a boss: the one the contribution carried, else a page of this diary, else its number.
local function BossName(b)
    if type(b.n) == "string" and b.n ~= "" then return b.n end
    local entries = SkaldCharDB and SkaldCharDB.entries or {}
    for i = #entries, 1, -1 do
        local e = entries[i]
        if type(e) == "table" and e.kind == "boss" and e.enc == b.enc and type(e.arg) == "string" then return e.arg end
    end
    return "#" .. tostring(b.enc)
end
-- A name as the game wrote it, without a "-Realm" at the end. Forever's characters have a first name and a surname
-- ("Aelyndra Moonshade", seen on 2026-12-05), so a space is part of the name, not the start of a realm.
local function Short(name)
    local n = tostring(name or "?"):gsub("%-.*$", ""):gsub("^%s+", ""):gsub("%s+$", "")
    return n ~= "" and n or "?"
end
-- A test contribution (/skald chronicle send without a dungeon) carries only the fixture bosses (C.BOSSES, 900001...): it
-- proves the channel and stays out of the book.
local function IsTest(c)
    for _, b in ipairs(c.bosses or {}) do if (b.enc or 0) < 900000 then return false end end
    return true
end

function C.LiveView()
    local store, guild = C.Book(false)
    local real = ns.Chronicle.NewStore()
    for k, c in pairs(store and store.contribs or {}) do
        if not IsTest(c) then real.contribs[k] = c; real.order[#real.order + 1] = k end
    end
    local chapters = ns.Chronicle.Chapters(real)
    C.chapterCount = #chapters
    -- page 0 is the contents; 1.. the chapters (a book without one still has page 1, for your preview)
    C.page = math.max(0, math.min(C.page or 0, math.max(1, #chapters)))
    local index = math.max(1, C.page)
    local v = { guild = guild or UI.NET_NO_GUILD, count = #chapters, index = index, summary = C.page == 0 }
    local ch = chapters[index]
    -- the contents: your expeditions and the chapters of the book
    v.chapterRows, v.expeditions = {}, {}
    for i, c in ipairs(chapters) do
        if #v.chapterRows < C.SUMMARY_ROWS then
            v.chapterRows[#v.chapterRows + 1] = { index = i, place = C.InstanceName(c.iid), when = date(UI.DATE_FORMAT, c.t0), count = c.count }
        end
    end
    for _, x in ipairs(C.Expeditions()) do
        if #v.expeditions >= C.SUMMARY_ROWS then break end
        local at
        for i, c in ipairs(chapters) do
            if c.iid == x.iid and x.t0 <= (c.t1 or c.t0) + 4 * 3600 and x.t1 >= c.t0 - 4 * 3600 then at = i; break end
        end
        v.expeditions[#v.expeditions + 1] = { key = x.key, place = C.InstanceName(x.iid), when = date(UI.DATE_FORMAT, x.t0),
            state = C.OwnState(x.key), chapter = at }
    end
    local me = RealMe()
    if ch then
        local place = C.InstanceName(ch.iid)
        v.heading = string.format(UI.LIVE_HEADING, place)
        v.meta = date(UI.DATE_FORMAT, ch.t0) .. " · " .. place
        v.map = ns.ZoneCard and ns.ZoneCard.INSTANCE_ART and ns.ZoneCard.INSTANCE_ART[ch.iid] or nil
        v.bosses = {}
        for _, b in ipairs(ch.bosses) do v.bosses[#v.bosses + 1] = BossName(b) end
        if ch.count == 1 then
            v.synthesis = #ch.bosses == 1 and UI.LIVE_SYNTH_ONE_ONE or string.format(UI.LIVE_SYNTH_ONE, #ch.bosses)
        else
            v.synthesis = #ch.bosses == 1 and string.format(UI.LIVE_SYNTH_MANY_ONE, ch.count) or string.format(UI.SYNTHESIS, ch.count, #ch.bosses)
        end
        v.memories, v.memoryAuthors = {}, {}
        for _, by in ipairs(ch.authors) do
            v.memoryAuthors[#v.memoryAuthors + 1] = Short(by)
            local text
            for _, n in ipairs(ch.notes) do if n.by == by and n.text and n.text ~= "" then text = n.text end end
            local mine = me and ns.Comms.SameName(by, me)
            if text and #v.memories < 2 then
                v.memories[#v.memories + 1] = { by = Short(by), text = text, state = mine and "sent" or "received" }
            end
        end
    else
        v.empty = true
        v.heading = UI.LIVE_EMPTY_TITLE
        v.synthesis = UI.LIVE_EMPTY
    end
    -- your own contribution: the newest dungeon of the diary (never the test one)
    local own, test = C.Contribution(1)
    if own and not test then
        local place = C.InstanceName(own.iid)
        local names = {}
        for _, b in ipairs(own.bosses) do names[#names + 1] = BossName(b) end
        local when = date(UI.DATE_FORMAT, own.t0) .. " · " .. date("%H:%M", own.t0) .. "–" .. date("%H:%M", own.t1)
        v.own = own
        v.ownTitle = (string.format(UI.LIVE_HEADING, place):gsub("\n", ": "))
        v.ownFacts = string.format(UI.FACTS_BODY, place, when, table.concat(names, ", "))
        local outgoingNames = { me or "?" }
        for _, name in ipairs(own.with or {}) do outgoingNames[#outgoingNames + 1] = name end
        v.ownNames = table.concat(outgoingNames, ", ")
        v.ownState = C.OwnState(C.OwnKey(own))
    end
    return v
end

-- The buttons of the live page. Returns the line to show under them.
function C.LiveAction(key, note)
    local own, test = C.Contribution(1)
    if not own or test then return UI.LIVE_NO_OWN end
    local ownKey = C.OwnKey(own)
    note = ns.Chronicle.CleanText(note or "", ns.Chronicle.MAX_NOTE)
    if key == "share" then
        if not C.NetOn() then return UI.NET_NEED_ON end
        local lines, said, ok = C.NetSend("new", note)
        if ok then
            -- the game may take it at once: then "sent" is already there and must not go back to "queued"
            if C.OwnState(ownKey) ~= "sent" then C.SetOwnState(ownKey, "queued") end
            return said
        end
        return lines and lines[1] or UI.NET_NO_SEND
    elseif key == "private" then
        local store = C.Book(true)
        if not store then return UI.NET_NO_GUILD end
        local c = C.Contribution(tonumber(SkaldDB.chronicleRev) or 1, note)
        if c then ns.Chronicle.Add(store, RealMe() or "?", c) end
        C.SetOwnState(ownKey, "private")
        return UI.LIVE_PRIVATE_DONE
    elseif key == "dismiss" then
        C.SetOwnState(ownKey, "dismissed")
        return UI.LIVE_DISMISSED
    end
end
