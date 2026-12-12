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
C.MAP, C.MAP_W, C.MAP_H, C.NOTE_VIEW = "map_deadmines", 276, 132, 34   -- the hand-drawn map of the instance (512x256), the note box's visible height
C.MAP_FRAME_EDGE = 241 / 256   -- the outer lower ink rule in map_thumb_frame, before its transparent bottom margin
-- Display bounds of the existing drawings, excluding their transparent canvas margins.
C.MAP_CROPS = {
    map_alcaz_prison = { 0.244141, 0.750000, 0.050781, 0.949219, 1.126087 },
    map_alterac_valley = { 0.048828, 0.951172, 0.035156, 0.960938, 1.949367 },
    map_arathibasin = { 0.048828, 0.951172, 0.039062, 0.960938, 1.957627 },
    map_blackfathom = { 0.054688, 0.951172, 0.046875, 0.964844, 1.953191 },
    map_blackmaw_hold = { 0.085938, 0.863281, 0.054688, 0.949219, 1.737991 },
    map_blackrockdepths = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_blackrockspire = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_blackwinglair = { 0.048828, 0.951172, 0.035156, 0.960938, 1.949367 },
    map_dalaran = { 0.281250, 0.685547, 0.050781, 0.949219, 0.900000 },
    map_darkspear_bg = { 0.111328, 0.871094, 0.085938, 0.914062, 1.834906 },
    map_deadmines = { 0.048828, 0.951172, 0.035156, 0.960938, 1.949367 },
    map_demon_fall_canyon = { 0.109375, 0.894531, 0.062500, 0.933594, 1.802691 },
    map_diremaul = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_drowned_city = { 0.140625, 0.871094, 0.054688, 0.953125, 1.626087 },
    map_excavation_wetlands = { 0.070312, 0.923828, 0.042969, 0.949219, 1.883621 },
    map_eyestorm = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_gilneas_bg = { 0.226562, 0.753906, 0.042969, 0.957031, 1.153846 },
    map_gnomeregan = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_hall_of_thanes = { 0.089844, 0.910156, 0.003906, 0.992188, 1.660079 },
    map_karazhan_crypts = { 0.101562, 0.894531, 0.035156, 0.945312, 1.742489 },
    map_kroldok = { 0.218750, 0.783203, 0.054688, 0.949219, 1.262009 },
    map_maraudon = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_moltencore = { 0.048828, 0.951172, 0.039062, 0.964844, 1.949367 },
    map_naxxramas = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_onyxia = { 0.048828, 0.951172, 0.039062, 0.960938, 1.957627 },
    map_ragefire = { 0.048828, 0.951172, 0.039062, 0.960938, 1.957627 },
    map_razorfendowns = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_razorfenkraul = { 0.048828, 0.951172, 0.039062, 0.964844, 1.949367 },
    map_ruins_lordaeron = { 0.275391, 0.705078, 0.042969, 0.957031, 0.940171 },
    map_ruinsahnqiraj = { 0.048828, 0.951172, 0.035156, 0.914062, 2.053333 },
    map_scarlet_enclave = { 0.113281, 0.888672, 0.042969, 0.960938, 1.689362 },
    map_scarletmonastery = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_scholomance = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_shadowfang = { 0.048828, 0.951172, 0.035156, 0.960938, 1.949367 },
    map_shapers_terrace = { 0.107422, 0.873047, 0.042969, 0.960938, 1.668085 },
    map_stockade = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_stratholme = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_sunkentemple = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_templeahnqiraj = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_uldaman = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_wailingcaverns = { 0.048828, 0.951172, 0.039062, 0.960938, 1.957627 },
    map_warsong = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_zulfarrak = { 0.048828, 0.951172, 0.035156, 0.964844, 1.941176 },
    map_zulgurub = { 0.048828, 0.951172, 0.035156, 0.960938, 1.949367 },
}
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
    local body, muted = SkaldAPI.C_BODY, SkaldAPI.C_MUTED
    local tooltip = _G.GameTooltip
    local f = CreateFrame("Frame", nil, outer)
    f:SetAllPoints(outer)
    f:Hide()
    SkaldAPI.PageHeading(f, UI.SUM_MINE, 0, UI.SUM_MINE_SUB)
    local right = SkaldAPI.PageHeading(f, UI.SUM_BOOK, RX)
    local function Column(x, heading, message)
        local area = SkaldAPI.ScrollArea(f, x, -SkaldAPI.PageStyle.contentY, CW, C.SUMMARY_ROWS * 44)
        area.scrollStep = 132
        local empty = SkaldAPI.EmptyState(f, x, heading, message)
        local range = f:CreateFontString(nil, "OVERLAY", "SkaldSmall")
        range:SetPoint("TOPLEFT", x, -424); range:SetWidth(CW); range:SetJustifyH("CENTER")
        ns.ThemeText(range, muted[1], muted[2], muted[3])
        local column = { area = area, rows = {}, empty = empty, range = range, items = {} }
        for i = 1, C.SUMMARY_ROWS + 1 do
            local row = CreateFrame("Button", nil, area.child)
            row:SetSize(area.contentWidth, 40)
            row.icon = row:CreateTexture(nil, "ARTWORK")
            row.icon:SetSize(30, 30); row.icon:SetPoint("TOPLEFT", 0, -2)
            row.title = row:CreateFontString(nil, "OVERLAY", "SkaldBody")
            row.title:SetPoint("TOPLEFT", 38, -2); row.title:SetJustifyH("LEFT")
            ns.ThemeText(row.title, body[1], body[2], body[3])
            row.meta = row:CreateFontString(nil, "OVERLAY", "SkaldSmall")
            row.meta:SetPoint("TOPLEFT", 38, -21); row.meta:SetWidth(area.contentWidth - 38)
            row.meta:SetWordWrap(false); row.meta:SetJustifyH("LEFT")
            ns.ThemeText(row.meta, muted[1], muted[2], muted[3])
            row.line = row:CreateTexture(nil, "ARTWORK")
            row.line:SetPoint("BOTTOMLEFT", 0, 0); row.line:SetSize(area.contentWidth, 1)
            ns.ThemeFill(row.line, muted[1], muted[2], muted[3], 0.3)
            row.glow = row:CreateTexture(nil, "BACKGROUND")
            row.glow:SetAllPoints(); ns.ThemeFill(row.glow, 0.43, 0.12, 0.10, 0.08); row.glow:Hide()
            row:SetScript("OnEnter", function(self)
                self.glow:Show()
                if self.fullTitle then tooltip:SetOwner(self, "ANCHOR_TOP"); tooltip:SetText(self.fullTitle); tooltip:Show() end
            end)
            row:SetScript("OnLeave", function(self) self.glow:Hide(); tooltip:Hide() end)
            row:SetScript("OnClick", function(self) if self.Go then self.Go(); refresh() end end)
            column.rows[i] = row
        end
        function column.Draw(self, offset)
            local first = math.floor(offset / 44)
            for i, row in ipairs(self.rows) do
                local index = first + i
                local item = self.items[index]
                row:SetShown(item ~= nil)
                if item then
                    row:ClearAllPoints(); row:SetPoint("TOPLEFT", 0, -(index - 1) * 44)
                    row.fullTitle = item.place
                    SkaldAPI.FitLabel(row.title, item.place, area.contentWidth - 38, { "SkaldBody", "SkaldControl", "SkaldSmall" })
                    row.meta:SetText(item.meta)
                    row.icon:SetTexture(C.TEX .. item.icon)
                    row.icon:SetDesaturated(item.faded); row.icon:SetAlpha(item.faded and 0.45 or 1)
                    row.Go = item.Go
                else row.Go = nil end
            end
            range:SetShown(#self.items > C.SUMMARY_ROWS)
            range:SetText(string.format(L.ATLAS_WHEEL.RANGE, first + 1,
                math.min(#self.items, math.ceil((offset + area:GetHeight()) / 44)), #self.items))
        end
        area:SetScript("OnVerticalScroll", function(self, offset) self:PaintScroll(offset); column:Draw(offset) end)
        function column.Fill(self, items, key)
            self.items = items
            area:SetShown(#items > 0); empty:SetShown(#items == 0)
            area:SetContentHeight(#items * 44, key)
            self:Draw(area:GetVerticalScroll())
        end
        return column
    end
    local mine = Column(0, UI.SUM_MINE, UI.SUM_MINE_EMPTY)
    local chapters = Column(RX, UI.LIVE_EMPTY_TITLE, UI.SUM_BOOK_EMPTY)
    local ICON = { sent = "chronicle_shared", private = "chronicle_kept" }
    f.Fill = function(v)
        right:SetHeading(UI.SUM_BOOK, v.guild)
        local own, shared = {}, {}
        for _, item in ipairs(v.expeditions or {}) do
            local x = item
            own[#own + 1] = { place = x.place, meta = x.when .. " · " .. (UI.SUM_STATE[x.state] or UI.SUM_STATE.draft),
                icon = ICON[x.state] or "chronicle_shared", faded = ICON[x.state] == nil,
                Go = function() C.selected = x.key; C.page = math.max(1, x.chapter or 1) end }
        end
        for _, item in ipairs(v.chapterRows or {}) do
            local ch = item
            shared[#shared + 1] = { place = ch.place, meta = ch.when .. " · " .. (ch.count == 1 and UI.SUM_VOICE_ONE or string.format(UI.SUM_VOICES, ch.count)),
                icon = "guild_crest", faded = false, Go = function() C.selected = nil; C.page = ch.index end }
        end
        mine:Fill(own, (v.guild or "") .. tostring(v.expeditions and v.expeditions[1] and v.expeditions[1].key or ""))
        chapters:Fill(shared, (v.guild or "") .. tostring(v.chapterRows and v.chapterRows[1] and v.chapterRows[1].when or ""))
    end
    f.mine, f.chapters = mine.rows, chapters.rows
    f.mineColumn, f.chapterColumn = mine, chapters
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
    local hero = panel:CreateTexture(nil, "ARTWORK")
    hero:SetSize(C.MAP_W, C.MAP_H)
    hero:SetPoint("TOP", panel, "TOPLEFT", MID, -66)
    hero:SetTexture(C.TEX .. C.MAP)
    ns.ThemeAlpha(hero, 1, 0.85)
    local heroFrame = panel:CreateTexture(nil, "OVERLAY", nil, 1)
    -- The frame reaches further down than the map (its thin rules take the stretch), so the crest sits on the
    -- lower rule below the drawing instead of over it (Dalaran fills its picture down to the edge: seen 2026-12-05).
    local crestSize, titleHeight, metaHeight = 34, 22, 16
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
    title:SetText(UI.INSTANCE)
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
    local bossScroll = SkaldAPI.ScrollArea(panel, 0, ornamentY - 42, CW, 18)
    local bossLine = Text(0, 0, bossScroll.contentWidth, "SkaldBody", body, nil, "LEFT", bossScroll.child)
    bossLine:SetSpacing(2)
    local synthesis = Text(0, ornamentY - 68, CW, "SkaldItalic", body, 34, "CENTER")

    local function SetChapterPicture(map)
        local crop = C.MAP_CROPS[map or ""] or { 0, 1, 0, 1, 2 }
        local mapW, mapH = math.min(C.MAP_W, C.MAP_H * crop[5]), C.MAP_H
        mapH = mapW / crop[5]
        hero:SetSize(mapW, mapH)
        hero:SetTexCoord(crop[1], crop[2], crop[3], crop[4])
        local pad = (mapH / 0.88 - mapH) / 2
        local frameH = (pad + mapH + crestSize / 2 + 2) / C.MAP_FRAME_EDGE
        heroFrame:SetSize(mapW / 0.88, frameH)
        heroFrame:ClearAllPoints(); heroFrame:SetPoint("TOP", hero, "TOP", 0, pad)
        local edge = 66 - pad + C.MAP_FRAME_EDGE * frameH
        local crestY = edge - crestSize / 2
        crest.frame:ClearAllPoints(); crest.frame:SetPoint("TOPLEFT", MID - crestSize / 2, -crestY)
        local titleY = crestY + crestSize + 8
        title:ClearAllPoints(); title:SetPoint("TOPLEFT", 0, -titleY)
        local metaY = titleY + titleHeight + 4
        meta:ClearAllPoints(); meta:SetPoint("TOPLEFT", 0, -metaY)
        ornamentY = -(metaY + metaHeight + 10)
        divider:ClearAllPoints(); divider:SetPoint("TOPLEFT", 0, ornamentY)
        rule:ClearAllPoints(); rule:SetPoint("TOPLEFT", 0, ornamentY - 7)
        bossHead:ClearAllPoints(); bossHead:SetPoint("TOPLEFT", 0, ornamentY - 22)
        bossScroll:ClearAllPoints(); bossScroll:SetPoint("TOPLEFT", 0, ornamentY - 42)
    end
    local function SetBosses(list)
        bossLine:SetHeight(0); bossLine:SetText(list)
        local h = bossLine:GetStringHeight()
        h = type(h) == "number" and math.max(18, h) or 18
        local view = math.min(60, math.max(18, h))
        bossScroll:SetHeight(view)
        bossScroll:SetContentHeight(h, tostring(C.demo) .. ":" .. tostring(C.page or 0) .. list)
        synthesis:ClearAllPoints(); synthesis:SetPoint("TOPLEFT", 0, ornamentY - 50 - view)
    end
    local chapterEmpty = SkaldAPI.EmptyState(panel, 0, UI.LIVE_EMPTY_TITLE, UI.LIVE_EMPTY)

    -- a map the chronicle has no art for: the compass alone in the frame
    local compass = panel:CreateTexture(nil, "ARTWORK")
    compass:SetSize(64, 64)
    compass:SetPoint("CENTER", hero, "CENTER", 0, 0)
    compass:SetTexture(C.TEX .. "map_compass")
    compass:Hide()
    -- Signed memories keep their complete text and chosen reading size. The quotation area scrolls
    -- when two long accounts need more room; the review and its buttons stay in their own section.
    local memoryScroll = SkaldAPI.ScrollArea(panel, RX, -54, CW, 108)
    local memoryChild = memoryScroll.child
    local memories = {}
    for i = 1, 2 do
        local y = -56 - (i - 1) * 54
        memories[i] = {
            seal = Art("quill", RX, y - 1, 28),
            author = Text(12, y - 34, memoryScroll.contentWidth - 12, "SkaldSmall", head, 16, nil, memoryChild),
            state = Text(RX + CW - 150, y + 1, 128, "SkaldSmall", muted, 16, "RIGHT"),
            icon = StateIcon(RX + CW - 20, y),
            note = Text(12, y, memoryScroll.contentWidth - 12, "SkaldItalic", body, nil, nil, memoryChild),
        }
        memories[i].author:SetJustifyH("RIGHT")
        local line = memoryChild:CreateTexture(nil, "ARTWORK")
        line:SetPoint("TOPLEFT", 0, y)
        line:SetSize(1, 48)
        ns.ThemeFill(line, muted[1], muted[2], muted[3], 0.35)
        memories[i].line = line
    end
    -- Each quotation keeps its signature directly below the words, at its measured height.
    local function StackMemories()
        local y, key = 0, {}
        for _, m in ipairs(memories) do
            if m.line:IsShown() then
                m.note:SetHeight(0)
                local ok, h = pcall(m.note.GetStringHeight, m.note)
                h = (ok and type(h) == "number" and h > 0) and h or 16
                m.note:ClearAllPoints(); m.note:SetPoint("TOPLEFT", 12, y); m.note:SetHeight(h)
                m.author:ClearAllPoints(); m.author:SetPoint("TOPLEFT", 12, y - h - 2)
                m.line:ClearAllPoints(); m.line:SetPoint("TOPLEFT", 0, y + 1); m.line:SetHeight(h + 17)
                key[#key + 1] = (m.note:GetText() or "") .. "\031" .. (m.author:GetText() or "")
                y = y - h - 24
            end
        end
        local signature = tostring(C.demo) .. ":" .. tostring(C.page or 0) .. table.concat(key, "\030")
        memoryScroll:SetContentHeight(-y, signature)
        memoryScroll:SetShown(#key > 0)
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
    writeMemory:SetScript("OnEnter", function() ns.ThemeAlpha(writeMemory.text, 0.7, 1) end)
    writeMemory:SetScript("OnLeave", function() ns.ThemeAlpha(writeMemory.text, 1, 1) end)
    emptyMemory.write = writeMemory
    local function ShowEmptyMemory(shown, authors, canWrite)
        emptyMemory.title:SetShown(shown)
        emptyMemory.text:SetShown(shown)
        emptyMemory.seal.frame:SetShown(shown)
        writeMemory:SetShown(shown and canWrite)
        if not shown then return end
        emptyMemory.seal.texture:SetTexture(C.TEX .. "dd_scroll")
        ns.ThemeBackdrop(emptyMemory.seal.frame, {0,0,0,0}, {0,0,0,0})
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
    -- The full outgoing facts and names remain readable at the chosen text size.
    local factsScroll = SkaldAPI.ScrollArea(panel, RX, -219, CW, 42)
    local facts = Text(0, 0, factsScroll.contentWidth, "SkaldBody", body, nil, nil, factsScroll.child)
    local function SetFacts(text)
        facts:SetHeight(0); facts:SetText(text or "")
        local h = facts:GetStringHeight()
        h = type(h) == "number" and math.max(42, h) or 42
        facts:SetHeight(h); factsScroll:SetContentHeight(h, tostring(C.page or 0) .. (text or ""))
    end
    local namesHead = Text(RX, -264, CW, "SkaldSmall", muted, 14)
    namesHead:SetText(UI.NAMES)
    local namesScroll = SkaldAPI.ScrollArea(panel, RX, -279, CW, 18)
    local names = Text(0, 0, namesScroll.contentWidth, "SkaldBody", body, nil, nil, namesScroll.child)
    local function SetNames(text)
        names:SetHeight(0); names:SetText(text)
        local h = names:GetStringHeight()
        namesScroll:SetContentHeight(type(h) == "number" and h or 18, tostring(C.page or 0) .. (text or ""))
    end
    local reviewEmpty = SkaldAPI.EmptyState(panel, RX, L.EDITORIAL.REVIEW_EMPTY_TITLE, UI.LIVE_NO_OWN, { y = 190 })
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
        local button = SkaldAPI.MakeButton(panel, width, SkaldAPI.PageStyle.controlH, caption, style)
        button:SetPoint("TOPLEFT", RX + x, -350)
        button:SetScript("OnClick", function()
            if not C.state then return end
            CommitNote()
            note:ClearFocus()
            if C.demo then
                C.state.status = state
                C.state.feedback = UI.NOT_SENT
            else
                C.state.feedback = C.LiveAction(key, C.state.note, C.state.ownKey)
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
        leftHeading:SetHeading(UI.TITLE, UI.DEMO_GUILD .. " · " .. UI.DEMO_LABEL)
        rightHeading:SetHeading(UI.MEMORIES, UI.DEMO_NOTICE)
        ShowEmptyMemory(false)
        chapterEmpty:Hide(); reviewEmpty:Hide()
        title:SetText(UI.INSTANCE)
        meta:SetText(date(UI.DATE_FORMAT, C.T0) .. " · " .. UI.INSTANCE)
        suggested:SetText(UI.CHAPTER_TITLE)
        hero:SetTexture(C.TEX .. C.MAP)
        SetChapterPicture(C.MAP)
        for _, region in ipairs({ hero, heroFrame, crest.frame, bossHead, bossLine, previewHead, factsHead, factsScroll, facts, namesHead, names,
            noteFrame, status, feedback, optOut, privacy, title, meta, synthesis, bossScroll, namesScroll }) do region:Show() end
        suggested:Hide()
        compass:Hide()
        for _, b in pairs(actions) do b:Show() end
        local data = C.state.data
        local chapter = data.chapter
        local bosses = BossNames(chapter.bosses)
        SetBosses("· " .. table.concat(bosses, "\n· "))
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
            memory.note:SetFontObject("SkaldItalic"); memory.note:SetText(signed.text)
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
        SetNames(string.format(UI.NAMES_BODY, data.authors[1], data.authors[2]))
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
        leftHeading:SetHeading(UI.TITLE, v.localPreview and (v.guild .. " · " .. UI.STATUS_DRAFT)
            or (v.count > 0 and (v.guild .. " · " .. string.format(UI.LIVE_LABEL, v.index, v.count)) or v.guild))
        rightHeading:SetHeading(UI.MEMORIES, L.EDITORIAL.MEMORIES)
        FitText(title, v.heading, "SkaldHead2", titleHeight)
        meta:SetText(v.meta or "")
        SetChapterPicture(v.map)
        hero:SetShown(v.map ~= nil)
        if v.map then hero:SetTexture(C.TEX .. v.map) end
        heroFrame:SetShown(not v.empty)
        compass:SetShown(not v.empty and v.map == nil)
        crest.frame:SetShown(not v.empty)
        if not v.empty then ShowArt(crest) end
        bossHead:SetShown(not v.empty)
        -- Long boss lists scroll within their section and keep the summary clear of the folio.
        SetBosses("· " .. table.concat(v.bosses or {}, "\n· "))
        FitText(synthesis, v.synthesis or "", "SkaldItalic", 34)
        local withDivider = C.ArtAvailable("divider")
        if withDivider then divider:SetTexture(C.TEX .. "guild_divider"); divider2:SetTexture(C.TEX .. "guild_divider") end
        divider:SetShown(withDivider); divider2:SetShown(withDivider)
        rule:SetShown(not withDivider); rule2:SetShown(not withDivider)
        chapterEmpty:SetShown(v.empty == true)
        for _, region in ipairs({ title, meta, divider, rule, bossScroll, synthesis }) do
            if v.empty then region:Hide() end
        end
        if not v.empty then title:Show(); meta:Show(); bossScroll:Show(); synthesis:Show() end
        for i, memory in ipairs(memories) do
            local m = v.memories and v.memories[i]
            memory.author:SetText(m and ("— " .. m.by) or "")
            memory.note:SetFontObject("SkaldItalic"); memory.note:SetText(m and m.text or "")
            memory.state:SetText(m and StateLabel(m.state) or "")
            memory.seal.frame:SetShown(m ~= nil)
            if m then ShowArt(memory.seal); ShowState(memory.icon, m.state) else memory.icon.frame:Hide() end
            memory.seal.frame:Hide(); memory.icon.frame:Hide(); memory.state:Hide()
            memory.line:SetShown(m ~= nil)
            memory.note:SetShown(m ~= nil); memory.author:SetShown(m ~= nil)
            ns.ThemeText(memory.note, body[1], body[2], body[3])
        end
        StackMemories()
        C.state.drafts = C.state.drafts or {}
        if C.state.ownKey ~= v.ownKey then
            if C.state.ownKey then C.state.drafts[C.state.ownKey] = C.state.note or "" end
            C.state.ownKey = v.ownKey
            C.state.note = v.ownKey and (C.state.drafts[v.ownKey] or v.ownNote or "") or ""
            C.state.feedback = nil
        end
        local own = v.own
        ShowEmptyMemory(not v.memories or #v.memories == 0, v.memoryAuthors, own ~= nil)
        for _, region in ipairs({ factsHead, factsScroll, facts, namesHead, names, namesScroll, noteFrame, status }) do region:SetShown(own ~= nil) end
        suggested:Hide()
        for _, b in pairs(actions) do b:SetShown(own ~= nil and v.ownState ~= "queued") end
        optOut:Hide()
        previewHead:SetShown(own ~= nil)
        reviewEmpty:SetShown(own == nil)
        if own then
            suggested:SetText(v.ownTitle)
            SetFacts(v.ownFacts)
            SetNames(v.ownNames)
            status:SetText(StateLabel(v.ownState))
            ShowState(stateIcon, v.ownState)
            ShowDecision(v.ownState)
        else
            stateIcon.frame:Hide()
            ShowDecision(nil)
        end
        feedback:SetText(C.state.feedback or (own and "" or UI.LIVE_NO_OWN))
        feedback:SetShown(own ~= nil or (C.state.feedback ~= nil and C.state.feedback ~= ""))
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
        if SkaldAPI.RefreshFooter then SkaldAPI.RefreshFooter() end
    end
    panel.crest, panel.memories, panel.noteBox, panel.actions = crest, memories, note, actions
    panel.memoryScroll, panel.memoryChild = memoryScroll, memoryChild
    panel.memoryThumb = memoryScroll.thumb
    panel.bossScroll, panel.bossLine, panel.namesScroll = bossScroll, bossLine, namesScroll
    panel.chapterEmpty, panel.reviewEmpty = chapterEmpty, reviewEmpty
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
        Turn = function(delta) C.selected = nil; C.page = math.max(0, math.min(math.max(1, C.chapterCount or 0), (C.page or 0) + delta)); refresh() end,
        CanPrev = function() return not C.demo and (C.page or 0) > 0 end,
        CanNext = function() return not C.demo and (C.page or 0) < math.max(1, C.chapterCount or 0) end,
        Current = function() return C.demo and 1 or ((C.page or 0) + 1) end,
        Count = function() return C.demo and 1 or (math.max(1, C.chapterCount or 0) + 1) end,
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
function C.Contribution(rev, note, sourceKey)
    local chron = ns.Chronicle
    -- the expedition chosen in the contents (C.selected), else the newest
    local list = C.Expeditions()
    local pick = list[1]
    local wanted = sourceKey or C.selected
    if sourceKey then pick = nil end
    for _, x in ipairs(list) do if wanted and x.key == wanted then pick = x end end
    if sourceKey and not pick then return nil, false end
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

-- Bind a personal account to the chapter it actually witnessed, using the same adventure
-- rule as the shared book. Reading an old chapter must never prepare a different dungeon.
local function MatchesChapter(ch, own)
    if not ch or not own then return false end
    return ns.Chronicle.SameAdventure(
        { iid = ch.iid, t0 = ch.t0, t1 = ch.t1, bosses = ch.bosses, by = ch.authors[1], with = ch.authors },
        { iid = own.iid, t0 = own.t0, t1 = own.t1, bosses = own.bosses, by = RealMe(), with = own.with })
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
    local ch = chapters[index]
    local own, test = C.Contribution(1, nil, C.selected)
    if test then own = nil end
    local localPreview = false
    if C.page > 0 then
        if C.selected and own then
            local matched
            for i, chapter in ipairs(chapters) do if MatchesChapter(chapter, own) then matched = i; break end end
            if matched then
                C.page, index, ch = matched, matched, chapters[matched]
            else
                localPreview = true
            end
        elseif ch then
            if not MatchesChapter(ch, own) then
                own = nil
                for _, expedition in ipairs(C.Expeditions()) do
                    local candidate, probe = C.Contribution(1, nil, expedition.key)
                    if candidate and not probe and MatchesChapter(ch, candidate) then own = candidate; break end
                end
            end
        elseif own then
            localPreview = true
        end
        if localPreview then
            ch = { iid = own.iid, t0 = own.t0, t1 = own.t1, bosses = own.bosses,
                authors = { RealMe() or "?" }, notes = {}, count = 1 }
        end
    end
    local v = { guild = guild or UI.NET_NO_GUILD, count = #chapters, index = index, summary = C.page == 0,
        localPreview = localPreview }
    -- the contents: your expeditions and the chapters of the book
    v.chapterRows, v.expeditions = {}, {}
    for i, c in ipairs(chapters) do
        v.chapterRows[#v.chapterRows + 1] = { index = i, place = C.InstanceName(c.iid), when = date(UI.DATE_FORMAT, c.t0), count = c.count }
    end
    for _, x in ipairs(C.Expeditions()) do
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
        v.heading = place
        v.meta = date(UI.DATE_FORMAT, ch.t0) .. " · " .. date("%H:%M", ch.t0) .. "–" .. date("%H:%M", ch.t1)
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
    -- The personal review belongs to this chapter (or to the expedition explicitly selected in the contents).
    if own then
        local place = C.InstanceName(own.iid)
        local names = {}
        for _, b in ipairs(own.bosses) do names[#names + 1] = BossName(b) end
        local when = date(UI.DATE_FORMAT, own.t0) .. " · " .. date("%H:%M", own.t0) .. "–" .. date("%H:%M", own.t1)
        v.own = own
        v.ownKey = C.OwnKey(own)
        for _, contribution in pairs(store and store.contribs or {}) do
            if me and ns.Comms.SameName(contribution.by, me) and C.OwnKey(contribution) == v.ownKey then
                v.ownNote = contribution.note
            end
        end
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
function C.LiveAction(key, note, sourceKey)
    local own, test = C.Contribution(1, nil, sourceKey)
    if not own or test then return UI.LIVE_NO_OWN end
    local ownKey = C.OwnKey(own)
    if sourceKey and ownKey ~= sourceKey then return UI.LIVE_NO_OWN end
    C.selected = ownKey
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
