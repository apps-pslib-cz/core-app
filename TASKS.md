# Úkoly (TASKS)

Rozpad práce na kroky podle metodiky v `dev_notes/agentic-engineering.md`
(kapitola 4.5). Nadpis úkolu obsahuje pouze neměnné `T-N` ID; první pole
`nazev` nese jeho popisný název. Úkoly odkazují na kritéria ve `SPEC.md` i
související nápady v `IDEAS.md`. Stavy: `[ ]` připraveno · `[~]`
rozpracováno · `[!]` blokováno · `[x]` hotovo.

**Hotové úkoly se nemažou, ale zkracují** na `Hotovo (datum): ...` +
`Stav` — bez `Cíl`/`Splňuje`/`Závisí na`/`Riziko`, ty mají smysl jen
dokud se úkol plánuje a dělá. Důvod/souvislosti větších věcí mají trvalý
domov v `DECISIONS.md`, `TASKS.md` tu historii neopakuje podruhé.
Přechody stavů se automaticky zapisují do `LOGS.md`; záznam logu není
schválením ani důkazem splnění kritéria.

Appka postavená na téhle šabloně začíná vlastním `TASKS.md`.

## T-1
Hotovo (2026-11-02): IDEA-001, AC-5–AC-8; `npx vitest run` (44 testů),
`npx tsc --noEmit -p .`, `npm run lint`, `npm run agent:skills:check` a
`node --check` obou Node skriptů prošly.
Stav: [x] hotovo

## T-2
Hotovo (2026-11-03): IDEA-002, AC-9–AC-11, D-11. Ve větvi
`task/T-2-vetve-a-sister-repos`; odvozené repozitáře
(`projects-v1-app` T-53, `internship-v5-app` T-19, `evaluation-v1-app`
T-53) ve vlastních větvích téhož jména. AC-9: unit testy logu v gitu
(přepnutí větve/merge bez zápisu, necommitnutý přechod jednou,
`merge=union` bez konfliktu; ručně ověřeno, že bez `merge=union` merge
konfliktuje). AC-10: `AGENTS.md`, metodika 4.1, skill, `CONVENTIONS.md`.
AC-11: `SISTER-REPOS.md` + test, že názvy odvozených repozitářů jinde
nejsou (ručně ověřeno, že vložený odkaz test shodí). `npx tsc`,
`npx vitest run` (49 testů), `npm run lint`, `npm run agent:skills:check`;
v odvozených repech tsc a vitest. Neověřeno: Codex/Copilot hooky po
změně skriptu.
Stav: [x] hotovo

## T-3
Hotovo (2026-11-04): IDEA-003, AC-12, AC-14, D-12 a podklady k AC-2/AC-3; AC-13 čeká na ruční ověření v Claude Code. Ve větvi `task/T-3-vynuceni-a-rizika`. `permissions` a hook `scripts/guard-main-branch.mjs` v `.claude/settings.json` (`tests/unit/guardMainBranch.test.ts`, 6 testů); sekce „Třída rizika“ v `AGENTS.md` a ve skillu (test v `agentDocs.test.ts`); `tests/unit/apiAuthorization.test.ts` (24 testů). Ověřeno na Linuxové kopii zdrojů: `npx vitest run` (80 testů), `npx tsc --noEmit -p .`, `npm run lint`, `npm run agent:skills:check`; mutacemi (odstranění kontroly vlastního profilu, role u DELETE, `requireRole`, zákazu přidělení `admin`, ochrany `main`, třídy D v `AGENTS.md`) ověřeno, že testy selžou. Neověřeno: `permissions` a hook v běžícím Claude Code (AC-13), živé volání API (`curl`), běh na Windows; Copilot a Codex zůstávají bez vynucení (IDEA-004). Nález mimo úkol: `npm ci` selže s npm 10 (S-36).
Stav: [x] hotovo

## T-5
Hotovo (2026-11-05): IDEA-005, AC-15 až AC-18, D-13. Ve větvi `task/T-5-prevzeti-z-starter-kitu`. Příkazy `/discover-project`, `/plan-increment`, `/work-task` (`.claude/commands/`), subagent `task-executor`, `PROJECT.md`, `AGENT-NOTES.md` (`merge=union`), sekce „Vstupní postupy“, „Souhlas a důkaz“ a „Úrovně modelů a jazyk“ v `AGENTS.md` (195 řádků), věta ve skillu (zrcadlo přes `npm run agent:skills:sync`), metodika 4.2, 5 nových testů v `agentDocs.test.ts`. Ověřeno na Linuxové kopii (čistý klon z `main`, `npm install`, ignorovaný `src/generated` zkopírován z pracovní kopie): `npx vitest run` (86 testů), `npx tsc --noEmit -p .`, `npm run lint`, `npm run agent:skills:check`; mutacemi (model discover na `sonnet`, `Agent` v nástrojích executoru, zmizelý zákaz `TASKS.md` u executoru, chybějící `merge=union`, chybějící „ověřeno“ v `AGENTS.md`, neplatné `Model:`, překlep v `subagent_type`) ověřeno, že testy selžou. Neověřeno: AC-19 (příkazy a delegace v běžícím Claude Code), skutečná úspora tokenů, Copilot a Codex (IDEA-007); `AGENTS.md` zůstává česky (IDEA-006). `package-lock.json` beze změny (`npm ci` s npm 10 dál selhává, S-36).
Stav: [x] hotovo

## T-6
Hotovo (2026-11-05): IDEA-007 (část Copilot), AC-20, D-14. Ve větvi `task/T-6-prikazy-pro-copilot` (z T-5). Obaly `.github/prompts/{discover-project,plan-increment,work-task}.prompt.md` odkazují na `.claude/commands/` jako jediný zdroj a jen mapují nástroje (delegace přes `runSubagent`, bez připnutého modelu); `AGENTS.md`, README, CONVENTIONS, metodika (příloha A), `AGENT-NOTES.md`. Ověřeno na Linuxové kopii: `npx vitest run` (87 testů), `npx tsc --noEmit -p .`, `npm run lint`, `npm run agent:skills:check`; mutacemi (rozdílný popis, `execute` v analytickém obalu, chybějící `agent` ve `work-task`, chybný odkaz na zdroj) ověřeno, že test selže. Formát prompt files a čtení `.claude/agents` ve VS Code ověřeno jen z dokumentace (2026-11-05). Neověřeno: AC-21 (běh ve VS Code s Copilotem, přijetí aliasů `tools`, `runSubagent`), Codex.
Stav: [x] hotovo

## T-7
Hotovo (2026-11-05): IDEA-006, AC-22, D-15. Ve větvi `task/T-7-anglicky-agents` (z T-6). `AGENTS.md` přeložen do angličtiny včetně názvů sekcí (197 → 182 řádků, 10 575 → 10 556 bajtů; bajty tokeny neukazují); přejmenované odkazy v příkazech, obalech pro Copilot, skillu (zrcadlo přes `npm run agent:skills:sync`), hooku `guard-main-branch.mjs` a `CONVENTIONS.md`; české zůstaly názvy polí a štítky shrnutí. Ověřeno na Linuxové kopii: `npx vitest run` (89 testů), `npx tsc --noEmit -p .`, `npm run lint`, `npm run agent:skills:check`; mutacemi (česká próza v `AGENTS.md`, sekce přejmenována zpět, starý název v příkazu, starý název v hooku) ověřeno, že testy selžou. Neověřeno: skutečná úspora tokenů (tokenizér v prostředí nedostupný, IDEA-008), dopad na kvalitu dodržování pravidel modelem, odvozené repozitáře s vlastním `AGENTS.md` (zápis do `SISTER-REPOS.md` zbývá).
Stav: [x] hotovo

## T-8
Hotovo (2026-11-26): SISTER-REPOS S-38, S-45. Ve větvi `task/T-8-detail-page-layout`. `src/components/layouts/DetailPageLayout.tsx` (s `wide` a `intro`; opraveno `containerPy` přes Mantine `p`, zapojené `containerSize` a `onTabChange`, které se v kopiích ignorovaly) a `ResponsiveStackedSections.tsx`. Ověřeno: `tests/unit/detailPageLayout.test.tsx` (7 testů; mutací ověřeno, že bez oprav odsazení a `onTabChange` dva padají), `npx tsc --noEmit -p .`, `npx vitest run` (96 testů), `npm run lint`, `npx next build` (druhé spuštění, viz S-46); v Chromiu na dočasné stránce (smazaná): 1440 px dvě karty + široká přes oba sloupce (1288 px), 1000 px jeden sloupec, 390 px tři záložky a přepnutí, odsazení 16 px, `intro` mezi titulkem a kartami, bez chyb v konzoli. Mimo rozsah zapsáno: S-46 (Next.js ≤16.4.4), IDEA-009 (konflikty v `SISTER-REPOS.md`). Neověřeno: nasazení v odvozených appkách (nahrazení jejich kopií).
Stav: [x] hotovo

## T-9
Hotovo (2026-12-01): IDEA-010, AC-23, D-16. Ve větvi `task/T-9-kontext-rozpocet`. `scripts/context-budget.mjs` (`npm run agent:context`) počítá bajty `CLAUDE.md` + `AGENTS.md` + příkaz + celé soubory ze sekce „Load first“; 3 testy v `tests/unit/contextBudget.test.ts`. Výchozí měření na `main` před změnou: `/discover-project` 51 198 B, `/plan-increment` 58 079 B, `/work-task` 56 861 B (z toho `DECISIONS.md` 21 043 B, `SPEC.md` 10 391 B). Kopie pravidel o třídě rizika a větvi úkolu v `CONVENTIONS.md` (11 354 → 10 203 B) a ve skillu (4 529 → 4 074 B) nahrazeny odkazem na `AGENTS.md`; zrcadlo přes `npm run agent:skills:sync`. Ověřeno na Linuxové kopii: `npx vitest run` (99 testů), `npx tsc --noEmit -p .`, `npm run lint`, `npm run agent:skills:check`; mutací (`AGENTS.md` počítaný i jako soubor z „Load first“) ověřeno, že test selže. Neověřeno: úspora v tokenech (měří `/context`, IDEA-008); `AGENTS.md` beze změny (10 556 B), úsporu přinese až T-11.
Stav: [x] hotovo

## T-10
Hotovo (2026-12-02): IDEA-010, AC-24, D-16. Ve větvi `task/T-10-nastroj-zaznamu` (z T-9). `scripts/records.mjs` (`overview [--type] [--open]`, `show <ID>...`, `check`, `index [--write]`) nad `DECISIONS.md`, `TASKS.md`, `SPEC.md`, `PROJECT.md` a `IDEAS.md`; příklady v kódových blocích se nečtou, CRLF se normalizuje. `check` hlídá duplicitní ID, stav a tvar úkolů, `Závisí na`/`Splňuje`, pole a stavy nápadů a otevřených otázek, fázi, odkazy `#t-N`/`#idea-N`/`#q-N`, konfliktní značky, `Schválení:` u D-9 a novějších a aktuálnost indexu; index rozhodnutí je v `DECISIONS.md` mezi značkami `records:index`. `.claude/settings.json`: `allow` jen pro `overview`, `show` a `check`. 24 testů v `tests/unit/records.test.ts` (syntetické záznamy, 16 mutací, repozitář, `allow`). Přehled všech 64 záznamů má 5 602 B, jen rozhodnutí 1 443 B (celý `DECISIONS.md` má 23 KB). Ověřeno na Linuxové kopii: `npx vitest run` (123 testů), `npx tsc --noEmit -p .`, `npm run lint`, `npm run agent:skills:check`, `node scripts/records.mjs check` (PASS, 64 záznamů); mutacemi samotného nástroje (vypnutá kontrola duplicit, indexu a čtení stavu úkolu) ověřeno, že testy selžou. Neověřeno: `allow` v běžícím Claude Code (AC-27), běh na Windows (CRLF jen v syntetickém testu).
Stav: [x] hotovo

## T-11
Hotovo (2026-12-02): IDEA-010, AC-25, D-16. Ve větvi `task/T-11-zeshihleni-prikazu` (z T-10). `/discover-project`, `/plan-increment` a `/work-task` čtou záznamy přes `node scripts/records.mjs overview|show` a po zápisu spouštějí `check`; analytické příkazy mají v `allowed-tools` jen tři čtecí příkazy `records.mjs` (ne holé `Bash`), bez shellu se otevře jen nadpis daného ID. `AGENTS.md` má sekci „Records“ (182 → 191 řádků, 10 556 → 11 107 B), doplněn README a skill (zrcadlo přes `npm run agent:skills:sync`). `scripts/context-budget.mjs` počítá i částečné čtení (`FILE.md#sections` 3 000 B), skutečný výstup `overview` a jedno `show` (4 000 B; obojí je předpoklad). Měření před → po: `/discover-project` 51 198 → 34 812 B, `/plan-increment` 58 079 → 28 400 B, `/work-task` 56 861 → 22 441 B (`/discover-project` zůstává vyšší, protože do `SPEC.md` píše, takže ho otevírá celý). Limity v `tests/unit/contextBudget.test.ts` (37 000, 30 000, 24 000 B) a zákaz otevírat `DECISIONS.md` a `TASKS.md` celé; 2 testy v `agentDocs.test.ts`. Ověřeno na Linuxové kopii: `npx vitest run` (127 testů), `npx tsc --noEmit -p .`, `npm run lint`, `npm run agent:skills:check`, `node scripts/records.mjs check` (PASS); mutacemi (celé `TASKS.md` a `DECISIONS.md` v „Load first“ → 57 809 B, holé `Bash` v `allowed-tools`) ověřeno, že testy selžou. Neověřeno: úspora v tokenech (`/context`, IDEA-008), chování příkazů a oprávnění v běžícím Claude Code (AC-19, AC-27), Copilot bez shellu (zpětná cesta jen textem v příkazu a v obalu); `AGENTS.md` je o 551 B větší.
Stav: [x] hotovo

## T-12
Hotovo (2026-12-02): IDEA-010, AC-26, D-16. Ve větvi `task/T-12-akceptace` (z T-11). `/accept-task T-N | prirustek` (`.claude/commands/accept-task.md`, obal `.github/prompts/accept-task.prompt.md` bez shellu): předloží důkazy, zeptá se na přijmout / přijmout s výhradou / vrátit a čeká; za člověka nikdy nepřijme; zapíše `Akceptace (RRRR-MM-DD): ...` k úkolu a `Stav: [x]`, vrácený úkol přepíše do otevřené formy s `Vráceno`; přírůstek zapíše jako `D-N` se schválením v bodech. `records.mjs`: úkol `[~]` s důkazem `Hotovo (...)` má stav `akceptace`, `check` hlídá tvar `Akceptace` (jen u hotového úkolu) a od D-16 blok `Schválení` s poli Rozsah, Revize, Schválil, Datum (platné datum), D-1 až D-15 zůstávají volným textem. `AGENTS.md` (194 řádků) uvádí příkaz a blok; `context-budget` měří i `/accept-task` (24 769 B, limit 27 000). Testy: 7 nových případů v `records.test.ts`, 3 v `agentDocs.test.ts`. Ověřeno na Linuxové kopii: `npx vitest run`, `npx tsc --noEmit -p .`, `npm run lint`, `npm run agent:skills:check`, `node scripts/records.mjs check` (PASS); mutacemi (vypnutý blok schválení od D-16, povolená `Akceptace` u úkolu v akceptaci, změněná věta „never yours“, `execute` v obalu pro Copilot) ověřeno, že testy selžou. Neověřeno: běh `/accept-task` v živém Claude Code a ve VS Code s Copilotem (AC-19, AC-21, AC-27), úspora v tokenech (IDEA-008).
Stav: [x] hotovo

## T-14
Hotovo (2026-12-23): IDEA-011, AC-28, AC-29, D-17. Ve větvi `task/T-14-prikazy-a-agenti`. `/plan-increment` má `effort: high`; `/discover-project`, `/plan-increment` a `/accept-task` spouští jen člověk; `/discover-project` upozorní, že `model:` platí jen pro první tah. `/work-task`: nejdřív plán jednou až dvěma větami, úkol dělá model relace, deleguje se jen velký samostatný úkol A/B, cílené kontroly během práce, plná sada jednou, review u třídy C a změn API nebo autorizace (diff se předá souborem v `logs/`). `task-executor`: `effort: medium`, drobné nejasnosti rozhodne a nahlásí, spouští jen cílenou kontrolu. `nextjs-app-reviewer` přepsán: jen `Read, Glob, Grep`, `effort: high`, vzor API bere ze skillu, hlásí vše se závažností a jistotou (dřív práh 80 a pásmo 76–90 si odporovaly). Ověřeno na Linuxové kopii: `npx vitest run` (142 testů), `npx tsc --noEmit -p .`, `npm run lint`, `node scripts/records.mjs check` (PASS); příkaz pro diff vyzkoušen i s novým souborem; čtyřmi mutacemi (shell u reviewera, chybějící `disable-model-invocation`, jiný effort, výchozí delegování) ověřeno, že testy selžou. Neověřeno: chování v běžícím Claude Code (AC-19, AC-32), vhodnost hodnot effortu, Copilot.
Stav: [x] hotovo

## T-15
Hotovo (2026-12-23): IDEA-011, AC-30, D-17. Ve větvi `task/T-15-kratsi-instrukce` (z T-14). `AGENTS.md` 11 386 → 11 100 B: během práce cílená kontrola, plná sada jednou před předáním; metodika je označená jako text pro lidi, ne povinná četba; delegování a review podle D-17; pravidlo o rozsahu a dotazech. `CONVENTIONS.md` srovnán se stejným pravidlem o testech. Skill `agentic-engineering` zkrácen na nástrojově neutrální postup bez kopií z `AGENTS.md`, už neposílá číst celý `SPEC.md` a zná `/accept-task`. `nextjs-api-authz-review` hledá i `proxy.ts` (Next.js 16), dřív jen `middleware.ts`. Zrcadlo přes `npm run agent:skills:sync`, doplněn `README.md`. Ověřeno na Linuxové kopii: `npx vitest run` (145 testů), `npx tsc --noEmit -p .`, `npm run lint`, `npm run agent:skills:check`, `node scripts/records.mjs check` (PASS); mutací pravidla o jedné sadě ověřeno, že test selže. Neověřeno: vliv na chování modelu a spotřebu tokenů (IDEA-008).
Stav: [x] hotovo

## T-16
Hotovo (2026-12-23): IDEA-011, AC-31, D-17. Ve větvi `task/T-16-evidence-a-metodika` (z T-15). Metodika 4.3: effort vedle modelu, drobné úkoly se nedelegují, cílená kontrola a jedna plná sada, review hlásí vše se závažností a jistotou, postup po vydání nového modelu, příloha A pro Claude Code 2.1.354. `AGENT-NOTES.md` opravuje mylnou poznámku z T-11 o `allowed-tools`, komentáře v testech upřesněny. Měření před T-14 → po T-16: vždy načtené 11 397 → 11 111 B, `/discover-project` 35 084 → 36 285 B, `/plan-increment` 28 635 → 29 217 B, `/work-task` 22 654 → 23 397 B, `/accept-task` 24 703 → 24 925 B; příkazy tedy nečtou méně, roste `SPEC.md`, přehled záznamů a text `/work-task`. Limity: nový pro vždy načtené soubory (11 500 B), `/accept-task` 27 000 → 26 000 B, ostatní beze změny. Ověřeno na Linuxové kopii: `npx vitest run` (145 testů), `npx tsc --noEmit -p .`, `npm run lint`, `npm run agent:skills:check`, `node scripts/records.mjs check` (PASS). Neověřeno: AC-32 v běžícím Claude Code, úspora v tokenech (IDEA-008), běh testů na Windows.
Stav: [x] hotovo
