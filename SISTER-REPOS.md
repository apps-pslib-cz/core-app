# Odvozené repozitáře (SISTER-REPOS)

Tahle šablona (`core-app`) je výchozím bodem appek níže. Sdílejí s ní
autentizaci, role, správu uživatelů, `DataTable`, i18n, layout, skills
a metodiku, takže chyba nalezená v jednom repozitáři se často vyskytuje
i v ostatních. Tenhle soubor je **jediné místo**, kde se takové chyby
evidují - zapisuje sem práce v kterémkoli z repozitářů. Opravu v daném
repozitáři dělá práce v tom repozitáři (ve vlastní větvi úkolu), ne
odsud; po opravě tam se tady jen odškrtne stav.

| Repo | Role |
|---|---|
| `core-app` (tady) | šablona: auth, role, uživatelé, DataTable, i18n, layout, skills, metodika |
| `../projects-v1-app` | správa dlouhodobých (maturitních) prací |
| `../internship-v5-app` | správa odborných praxí |
| `../evaluation-v1-app` | hodnoticí průzkumy a rozvrh |

Nová appka postavená na šabloně přidá do tabulky řádek a do pole `Stav`
všech otevřených záznamů svůj sloupec.

## Formát záznamu

```
### S-N Krátký název (YYYY-MM-DD)
Popis: co je špatně a jak se to projeví.
Místo: soubor:řádek v repozitáři, kde se to našlo / odpovídající místa jinde.
Oprava: jak se to opravilo (repo, T-N, commit), případně návrh.
Stav: core-app [ ] · projects-v1-app [ ] · internship-v5-app [ ] · evaluation-v1-app [ ]
```

`[ ]` čeká na opravu · `[?]` neověřeno, jestli se repozitáře týká ·
`[x]` opraveno · `[-]` netýká se. Pod `Stav` se připisuje krátká
poznámka k opravě v každém repozitáři (datum, jak, čím ověřeno).
Záznam se smaže, až jsou všechna políčka `[x]` nebo `[-]` - historie
zůstane v gitu. Čísla `S-N` se nepřidělují znovu; nový záznam dostane
<<<<<<< HEAD
číslo o jedna vyšší než nejvyšší dosud použité (zatím S-39).
=======
číslo o jedna vyšší než nejvyšší dosud použité (zatím S-41).
>>>>>>> c3c16cefedeb31bde821230123983c8b7a96127e

Záznamy uzavřené před přesunem evidence sem (S-1 až S-29, na které
odkazují komentáře v kódu odvozených appek) jsou v historii gitu
`../evaluation-v1-app`: `git log -p -- SISTER-REPOS.md`.

## Otevřené záznamy

### S-30 Hlášky 409 u uživatelů s Prisma 7 adaptérem vždy obecné (2026-10-27)
Popis: `getUniqueUserFieldMessage` čte `error.meta.target`. Prisma 7
s driver adaptérem (`@prisma/adapter-pg`) ho neposílá - P2002 má
`meta.driverAdapterError.cause.constraint.index` (`users_email_key`)
nebo `.fields`. Duplicitní e-mail nebo OAuth ID tak vrátí jen „Zadaná
hodnota už existuje u jiného uživatele.“ místo konkrétní hlášky.
Místo: `src/app/api/v1/users/route.ts`, `src/app/api/v1/users/[id]/route.ts`
(`getUniqueUserFieldMessage`) - `core-app`, `projects-v1-app` (tam
i `src/app/api/v1/articles/route.ts` a `articles/[id]/route.ts`).
Oprava (`evaluation-v1-app`, 2026-10-27): sdílené `uniqueConstraintField`
/ `uniqueUserFieldMessage` (`src/libs/userErrors.ts`) čtou oba tvary,
název indexu `<tabulka>_<sloupec>_key` převedou na sloupec. Unit
`tests/unit/userErrors.test.ts`, e2e `tests/e2e/user-teacher.spec.ts`.
**Pozor (zjištěno z `projects-v1-app`, 2026-11-03):** `src/libs/userErrors.ts`
se v `evaluation-v1-app` nenašel v žádné větvi ani historii (`git log
--all -- "*userErrors*"` prázdné) - oprava tam byla pravděpodobně
necommitnutá a ztracená před týmhle zápisem. `evaluation-v1-app [x]`
níž stojí za přímé ověření, než se na něj někdo spolehne jako na zdroj
k opsání.
**Vyvráceno (`evaluation-v1-app`, 2026-11-03):** oprava ztracená není -
`src/libs/userErrors.ts` i oba testy jsou v commitu `325e85a` na
`origin/main`. Lokální klon jen nebyl stažený (`main` 9 commitů za
`origin/main`), proto je `git log --all` neviděl. Před závěrem „ztraceno“
nejdřív `git fetch` a hledat i v `origin/*`.
Stav: core-app [ ] · projects-v1-app [x] · internship-v5-app [?] · evaluation-v1-app [x]
Opraveno v `projects-v1-app` (T-54, 2026-11-03): referenční `userErrors.ts`
nedostupný (viz pozor výš), implementováno znovu od nuly jako
`src/libs/prismaErrors.ts` - `getUniqueConstraintField(error,
tableName)`/`isUniqueConstraintViolationOn(error, tableName, fieldName)`,
`tableName` jako parametr (ne auto-detekce prefixu z indexu - tabulky
s podtržítkem v názvu, např. `article_translations`, by jinak šlo
rozpojit víc způsoby). Postihovalo i `articles/route.ts`/
`articles/[id]/route.ts` (vlastní, novější kontrola na duplicitní
`slug`, co se díky týhle chybě nikdy nespustila - vracela 500 místo
409). Ověřeno `tsc`/`vitest` (476/476, nový `tests/unit/prismaErrors.test.ts`)
a živě proti **skutečně vyhozené** P2002 (ne mocku) pro oba případy
(`users`/email, `article_translations`/slug).

### S-31 Odkazy bez jazyka mimo menu přepínají do češtiny (2026-10-28)
Popis: stejná třída jako oprava menu (`localizedHref`), ale mimo hlavní
a postranní menu - přímé `<Link href="/...">`, `router.push("/...")`,
odkazy na detail v tabulkách, tlačítka „Domů“. Proxy cestu bez jazyka
přesměruje podle cookie / `Accept-Language` a `getLocale` pro samotné
`en-US` vrací češtinu - uživatel na `/en` po kliknutí skončí na `/cs`.
Místo: všude, kde se importuje `next/link` nebo volá `router.push` /
`replace` s cestou bez jazyka. Hrubý odhad (2026-10-28): `core-app`
7 míst (9 souborů s `next/link`), `projects-v1-app` 72 míst (48 souborů)
- část mohou být drobečky, které si jazyk doplní samy (`AppBreadcrumbs`).
Oprava (`evaluation-v1-app`, 2026-10-28): `localizedHref` je
idempotentní (cesta s jazykem zůstane; `/api/` a relativní beze změny;
`/?x` → `/cs?x`), `src/components/LocalizedLink.tsx` (obal `next/link`)
nahradil `next/link` ve všech souborech, ESLint `no-restricted-imports`
zakáže `next/link` jinde, `src/hooks/useLocalizedRouter.ts` pro `push` /
`replace`. Unit `tests/unit/localizedHref.test.ts`, e2e
`tests/e2e/localized-links.spec.ts` - bez opravy selže.
Stav: core-app [ ] · projects-v1-app [ ] · internship-v5-app [?] · evaluation-v1-app [x]
`projects-v1-app` (2026-11-18): rozsah ověřen přímo, ne jen odhadnut -
48 souborů s `next/link`, 43 volání `router.push`/`replace` s cestou bez
`localizedHref`/jazyka. Moc velké na "rutinní" opravu v rámci jiného
úkolu (T-60) - navrženo jako vlastní naplánovaný přírůstek (stejný vzor
jako tady: `LocalizedLink` + `useLocalizedRouter` + ESLint
`no-restricted-imports` na `next/link`). `src/components/projects/ProjectObjectives.tsx`
už `localizedHref` používá (T-59, ad-hoc, než tenhle záznam existoval) -
při systematické opravě nekolidovat, jen přejít na stejný vzor.

### S-32 Log stavů úkolů nepozná úkoly pod nadpisem 3. úrovně ani `T-6a` (2026-11-03)
Popis: `scripts/log-task-status.mjs` bral jako úkol jen `## T-<číslo>`.
`TASKS.md` členěný do etap (`## Etapa 1` → `### T-6a Název`) nebo s ID
s písmenem skript tiše přeskočil - hook běžel, `LOGS.md` zůstal prázdný,
žádná chyba. Kdo převzal skript 1:1 do appky s jiným formátem `TASKS.md`,
log stavů ve skutečnosti nemá.
Místo: `scripts/log-task-status.mjs` (`parseTaskStatuses`,
`readLatestStatuses`) - `core-app`, převzato 1:1 v `projects-v1-app`
(tam formát `## T-N Název` vyhovuje, chyba se neprojeví).
Oprava (`core-app`, 2026-11-03, z `evaluation-v1-app`): úkol je nadpis
2. nebo 3. úrovně `T-<číslo>[písmeno]`, končí dalším nadpisem stejné nebo
vyšší úrovně (etapa úkol uzavře, `####` uvnitř úkolu ne); totéž ID
v řádcích `LOGS.md`. Zpětně kompatibilní. Test `reads tasks under stage
headings and IDs with a letter suffix` v `tests/unit/taskStatusLog.test.ts`,
s původním skriptem selže. `npx vitest run` 50/50, tsc, skript na vlastním
`TASKS.md` bez zápisu.
Stav: core-app [x] · projects-v1-app [x] · internship-v5-app [?] · evaluation-v1-app [x]
<<<<<<< HEAD
`projects-v1-app`: převzít nový skript a test 1:1 (formát `TASKS.md` tam
funguje i se starým, jde jen o shodu se šablonou).
`projects-v1-app` (2026-11-04, T-56, větev `task/T-56-sync-core-app`): skript,
test a `.gitattributes` převzaty 1:1; `npx vitest run` 491/491, živě ověřeno,
že zápis pro neměnný `TASKS.md` nic nepřidá.
=======
Opraveno v `projects-v1-app` - zjištěno 2026-11-18, že už hotovo dřív
(commit `9e5e09b`, "sync task status log with core-app and merge LOGS.md
as union") - skript i test byly 1:1 shodné se šablonou ještě předtím, než
jsem se na to podíval; jen zápis sem chyběl.
>>>>>>> c3c16cefedeb31bde821230123983c8b7a96127e

### S-33 Pravidla agenta bez vynucení (2026-11-04)
Popis: `AGENTS.md` zakazuje commit do hlavní větve, čtení `.env` a ruční
zásahy do generovaného klienta a migrací, ale `.claude/settings.json` měl
jen logovací hooky. Pravidlo drželo pouze text, který agent v dlouhé relaci
může přehlédnout; `git push`, `reset` ani `rebase` nevyžadovaly potvrzení.
Místo: `.claude/settings.json`, `AGENTS.md` (sekce Omezení) - `core-app`;
odvozené repozitáře dědí stejnou kostru (neověřeno).
Oprava (`core-app`, T-3, 2026-11-04): `permissions` (deny/ask) a hook
`scripts/guard-main-branch.mjs` v `.claude/settings.json`, test
`tests/unit/guardMainBranch.test.ts` (ověřeno mutací), D-12. Jen Claude Code;
Copilot a Codex viz IDEA-004. Pravidla `permissions` ještě nejsou ověřena
v běžícím Claude Code (AC-13).
Stav: core-app [x] · projects-v1-app [x] · internship-v5-app [?] · evaluation-v1-app [x]
<<<<<<< HEAD
`projects-v1-app` (2026-11-04, T-56): `.claude/settings.json` (permissions + hook), `guard-main-branch.mjs` a testy převzaty 1:1; ověřeno testy a živě na `main` (blokace) i na větvi úkolu (povolení). Běžící Claude Code zůstává AC-13.
`evaluation-v1-app` (2026-11-04, T-55, větev `task/T-55-vynuceni-a-rizika`, D-31): `.claude/settings.json`, `guard-main-branch.mjs` a test 1:1; skript hooku proti repu na `main` → exit 2, s `git switch -c` → 0. Blokace v běžícím Claude Code na `main` až po merge (na `main` platí starý `settings.json`); `permissions` neověřeny (AC-13).
=======
- evaluation-v1-app (2026-11-17, T-87): ověřeno - `.claude/settings.json` má `deny`/`ask` a hook `guard-main-branch` (D-31), test `tests/unit/guardMainBranch.test.ts`.
- projects-v1-app (2026-11-18): ověřeno - `.claude/settings.json` má `PreToolUse` hook na `scripts/guard-main-branch.mjs`, test `tests/unit/guardMainBranch.test.ts` existuje (součást T-56/T-57 sync z core-app, předchází tomuhle zápisu).
>>>>>>> c3c16cefedeb31bde821230123983c8b7a96127e

### S-34 Třídy rizika chybí v `AGENTS.md` (2026-11-04)
Popis: Třídy A-D (metodika, kapitola 6) byly jen v `CONVENTIONS.md` a
v metodice. `AGENTS.md` ani skill je nezmiňovaly, takže je agent v praxi
nepoužil. `CONVENTIONS.md` navíc odkazoval na `AGENTS.md`, sekci Omezení,
kde plán ke schválení pro třídy C a D nebyl.
Místo: `AGENTS.md`, `.agents/skills/agentic-engineering/SKILL.md`,
`CONVENTIONS.md` (Třída rizika) - `core-app`; odvozené repozitáře s vlastním
`AGENTS.md`.
Oprava (`core-app`, T-3, 2026-11-04): sekce „Třída rizika“ v `AGENTS.md`,
věta ve skillu (zrcadlo přes `npm run agent:skills:sync`), opravený odkaz
v `CONVENTIONS.md`, test v `tests/unit/agentDocs.test.ts` (ověřeno mutací).
Stav: core-app [x] · projects-v1-app [x] · internship-v5-app [?] · evaluation-v1-app [x]
<<<<<<< HEAD
`projects-v1-app` (2026-11-04, T-56): sekce „Třída rizika“ v `AGENTS.md` převzata; věta ve skillu se nepřevzala - tahle appka skill `agentic-engineering` nemá.
`evaluation-v1-app` (2026-11-04, T-55): sekce v `AGENTS.md` (třída C navíc anonymita respondentů), věta ve skillu, odkaz v `CONVENTIONS.md`; místo `agentDocs.test.ts` (appka ho nemá) jen tento případ v `tests/unit/agentRules.test.ts`.
=======
- evaluation-v1-app (2026-11-17, T-87): ověřeno - sekce „Risk class“ v `AGENTS.md`, věta ve skillu `agentic-engineering`.
- projects-v1-app (2026-11-18): ověřeno - sekce „Risk class“ v `AGENTS.md` (T-56/T-57 sync z core-app, předchází tomuhle zápisu).
>>>>>>> c3c16cefedeb31bde821230123983c8b7a96127e

### S-35 Autorizace API bez testů (2026-11-04)
Popis: V `tests/unit` nebyl žádný test `RoleChecker`, `requireAuthentication`
ani autorizace route handlerů uživatelů. Kritéria AC-2 a AC-3 ve `SPEC.md`
tak neměla žádný důkaz a regrese (např. odstranění kontroly vlastního profilu
v `PUT /api/v1/users/[id]`) by prošla `tsc` i `vitest`.
Místo: `tests/unit/` - `core-app`; odvozené repozitáře s vlastními API route.
Oprava (`core-app`, T-3, 2026-11-04): `tests/unit/apiAuthorization.test.ts`
(24 testů; mutacemi ověřeno odstranění kontroly vlastního profilu, role u
DELETE, `requireRole` i zákazu přidělení `admin`). Je to vzor: odvozený
repozitář přidá stejné případy pro vlastní routy. Živé ověření `curl` zbývá.
<<<<<<< HEAD
Stav: core-app [x] · projects-v1-app [ ] · internship-v5-app [?] · evaluation-v1-app [ ]
`projects-v1-app` (2026-11-04, T-56): zatím neřešeno - šablonový test je pro model `roles: string[]`, appka má booleany; přepsání na vlastní routy je samostatný úkol.
`evaluation-v1-app` (2026-11-04): týká se - unit test autorizace rout uživatelů chybí (průzkumy kryje maticový `surveyPolicy.test.ts`, uživatele jen e2e proti DB). Šablonový test nejde 1:1: appka nemá `sync-active`/`sync-avatars`, má `timetableTeacherCode` a role `admin ⊇ management ⊇ user`. Samostatný úkol.
=======
Stav: core-app [x] · projects-v1-app [ ] · internship-v5-app [?] · evaluation-v1-app [x]
- evaluation-v1-app (2026-11-17, T-87): `tests/unit/apiAuthorization.test.ts` převzat ze šablony a přizpůsoben rolím `admin ⊇ management ⊇ user` (bez rout `sync-active`/`sync-avatars`, které appka nemá); všechny případy prošly bez úpravy rout.
- projects-v1-app (2026-11-18): potvrzeno - `tests/unit/apiAuthorization.test.ts` neexistuje. Nepřeneseno v rámci T-60 (moc velké na "rutinní" dávku vedle ostatních nálezů) - appka má navíc trojrolový model (`admin`/`evaluator`/`author`/`inviter` jako boolean pole, ne `roles: string[]`), takže převzetí vyžaduje víc přepisu než u `evaluation-v1-app`, ne jen 1:1 kopii. Navrženo jako samostatný úkol.
>>>>>>> c3c16cefedeb31bde821230123983c8b7a96127e

### S-36 `npm ci` selže s npm 10 (2026-11-04)
Popis: `package-lock.json` (lockfileVersion 3) projde `npm ci` s npm 11, ale
s npm 10.9.9 končí `EUSAGE ... Missing: typescript@5.9.3 from lock file`.
`docs/deployment.md` (krok „Instalace závislostí“) instaluje přes `npm ci`,
takže server s npm 10 instalaci nedokončí. `npm install` s npm 10 projde.
Verzi npm na produkčním serveru jsem neověřoval.
Místo: `package-lock.json`, `docs/deployment.md` - `core-app`; odvozené
repozitáře ze stejné šablony (neověřeno).
Oprava: neopraveno. Návrh: v `docs/deployment.md` uvést minimální verzi npm
(11), nebo lockfile znovu vygenerovat s npm 10 a ověřit `npm ci` v obou verzích.
<<<<<<< HEAD
Stav: core-app [ ] · projects-v1-app [?] · internship-v5-app [?] · evaluation-v1-app [ ]
`evaluation-v1-app` (2026-11-04): ověřeno na kopii `package.json` + lockfilu - npm 10.9.9 `npm ci --dry-run` → `Missing: typescript@5.9.3`, npm 11.21.1 projde. Příčina: nepovinná peer závislost `tsconfck` (pod `vite-tsconfig-paths`) na `typescript ^5`, appka má `typescript` 6. `docs/deployment.md` tu předepisuje jen Node LTS v20+ (s npm 10).

### S-37 Přenos anglického `AGENTS.md` do odvozených repozitářů (2026-11-06)
Popis: šablona přepsala `AGENTS.md` do angličtiny (D-15) a převzala pracovní postup
(příkazy, `task-executor`, `Model:`, `PROJECT.md`). Odvozené repozitáře s vlastním
`AGENTS.md` zůstávají na české verzi a nevidí nové sekce (Entry workflows, Model tiers,
Consent and evidence), takže příkazy `/work-task` a `/plan-increment` se na nich neopírají
o pravidla třídy a souhlasu.
Místo: `AGENTS.md` odvozených repozitářů (sekce „Pracovní postup“ / „Omezení“).
Oprava (`projects-v1-app`, T-57, 2026-11-06): `AGENTS.md` přeložen se stejnou strukturou,
projektové části zachovány; převzaty `.claude/commands/`, `.claude/agents/task-executor.md`,
`.github/prompts/`, `AGENT-NOTES.md` a `PROJECT.md` (fáze `realizace` jako předpoklad);
rozhodnutí D-23 v tom repozitáři. Ověřeno `tsc`, `vitest` 491/491, testy hooků 15/15.
Stav: core-app [x] · projects-v1-app [x] · internship-v5-app [ ] · evaluation-v1-app [x]
`evaluation-v1-app` (2026-11-06, T-56, větev `task/T-56-workflow-z-core-app`, D-32): `AGENTS.md`
přeložen se strukturou šablony, projektové části zachovány (anonymita respondentů, třída C
s anonymitou, e2e, sekce o šabloně); příkazy, `task-executor`, obaly pro Copilot, skill,
metodika 4.2 a hook 1:1; `PROJECT.md` (fáze `realizace`), `AGENT-NOTES.md`. Testy šablony
z `agentDocs.test.ts` přeneseny do `tests/unit/agentRules.test.ts` (s původním `AGENTS.md`
4 selžou). `tsc`, `vitest` 681/681, lint, `agent:skills:check`. Spuštění příkazů neověřeno.

### S-38 `/plan-increment` předepisuje formát úkolů šablony (2026-11-06)
Popis: příkaz říká „Write `T-N` records in `TASKS.md` in the project's format, exactly:“
a ukazuje formát šablony (`## T-N` + `- nazev:`). Odvozené appky mají vlastní formát
(`## T-N Název` v `projects-v1-app`, `### T-N Název` pod etapou v `evaluation-v1-app`),
takže příkaz převzatý 1:1 zapíše nové úkoly jinak než ty stávající a `TASKS.md` se rozpadne
na dva formáty. Log stavů zvládne oba (S-32), lidé a další příkazy ne.
Místo: `.claude/commands/plan-increment.md` (Part B) - `core-app`, převzato 1:1
v `projects-v1-app` a `evaluation-v1-app`.
Oprava: neopraveno v šabloně. `evaluation-v1-app` (D-32) to obchází pravidlem v `AGENTS.md`
(„Entry workflows“) a `CONVENTIONS.md`. Návrh pro šablonu: „Write `T-N` records in the
format already used in `TASKS.md`; a new repository uses:“ + stávající ukázka.
Stav: core-app [ ] · projects-v1-app [?] · internship-v5-app [?] · evaluation-v1-app [x]

### S-39 Test logu stavů úkolů v gitu padá na timeout pod zátěží (2026-11-06)
Popis: `merges LOGS.md rows appended on two branches without a conflict`
(`tests/unit/taskStatusLog.test.ts`) volá git přes 15krát. Na Windows v plné sadě
`npx vitest run` skončil dvakrát po sobě `Test timed out in 5000ms`, samotný soubor
projde (celý trvá 15-19 s). Čím víc testů v sadě, tím spíš selže.
Místo: `tests/unit/taskStatusLog.test.ts`, `describe("in a git repository")` - `core-app`
a všechny repozitáře, které test převzaly 1:1.
Oprava (`evaluation-v1-app`, 2026-11-06, T-56): `describe("in a git repository",
{ timeout: 30_000 }, ...)`; plná sada pak 681/681. Stejná úprava v pracovní kopii
`core-app` (necommitnutá), soubor tam samostatně 9/9.
Stav: core-app [x] · projects-v1-app [ ] · internship-v5-app [?] · evaluation-v1-app [x]
=======
Stav: core-app [ ] · projects-v1-app [?] · internship-v5-app [?] · evaluation-v1-app [x]
- evaluation-v1-app (2026-11-17): npm na produkčním serveru aktualizované (sdělil uživatel); `docs/deployment.md` beze změny.
- projects-v1-app (2026-11-18): stejný vzor potvrzen - `docs/deployment.md:201` taky `npm ci --omit=dev`, lokálně npm 11.13.0 (neprokazuje verzi na `prace.pslib.cz`). Neopraveno, stejný důvod jako tady - verze na produkčním serveru neznámá odsud.

### S-36 Schéma uživatele přijme libovolný název role (2026-11-05)
Popis: `RolesSchema` je `z.array(z.string())`, takže `POST`/`PATCH`
uživatele uloží do `User.roles` i neexistující roli (např. `teacher`).
Kontroly oprávnění neznámou roli ignorují (`RoleChecker` pracuje s
`APP_ROLES`) a zapisovat smí jen admin, dopad je proto malý: v DB zůstanou
role, které appka nezná a UI je neukáže. Zjištěno dočasným testem
v `internship-v5-app` (T-1): `CreateUserSchema` s `roles: ["teacher"]` projde.
Místo: `src/types/validation/users.ts` (`RolesSchema`) - `core-app`
a `internship-v5-app`; ostatní neověřeno.
Oprava: neopraveno. Návrh: `z.array(z.enum(APP_ROLES))` - přidání role do
`APP_ROLES` schéma rozšíří samo, takže důvod komentáře („aby nová role
nevyžadovala úpravu schématu“) zůstane splněný.
Stav: core-app [ ] · projects-v1-app [-] · internship-v5-app [ ] · evaluation-v1-app [x]
- evaluation-v1-app (2026-11-17, T-87): `RolesSchema` i `roles` v `UpdateUserSchema` = `z.array(z.enum(APP_ROLES))` (`src/types/validation/users.ts`); test `S-36b` v `tests/unit/apiAuthorization.test.ts`. Pozor: týkalo se i `UpdateUserSchema`, ne jen `CreateUserSchema`.
- projects-v1-app (2026-11-18): netýká se - role jsou boolean pole na `User` (`admin`/`evaluator`/`author`/`inviter`, `prisma/schema.prisma:66-67`), ne `roles: string[]` validované Zodem. Žádný `RolesSchema` tohoto tvaru v appce neexistuje.

### S-37 `withAuth` vrací nepřihlášenému 500 místo 401 (2026-11-12)
Popis: `authenticateApiRequest` nepřihlášenému nevrací výsledek se stavem
401, ale vyhodí `Unauthorized(...)`. `withAuth` (`src/hocs/withAuth.ts`)
výjimku nezachytí, takže Next.js vrátí `500`. Ověřeno v
`internship-v5-app`: `curl` bez přihlášení na `GET /api/v1/me/settings`
vrátí `500`, ostatní routy s `requireAuthentication` + `handleError` `401`.
Místo: `src/hocs/withAuth.ts` (jediné použití `src/app/api/v1/me/settings/route.ts`)
- `core-app` a `internship-v5-app` (soubor shodný); ostatní neověřeno.
Oprava: neopraveno. Návrh: `/api/v1/me/settings` přepsat na vzor
`requireAuthentication` + `try`/`catch` + `handleError` (skill
`nextjs-api-route-conventions`) a `withAuth` odstranit, nebo v `withAuth`
obalit volání `try`/`catch` s `handleError`.
Navíc: `PATCH /api/v1/me/settings` dovolí každému přihlášenému vypnout si
`allowAutoUpdate`; pak se mu při přihlášení přestanou synchronizovat role
z OAuth (`syncUserProfile` v `src/libs/auth.ts`) a odebranou roli (např.
`admin`) si ponechá. Návrh: `allowAutoUpdate` měnit jen adminem
(`PUT /api/v1/users/{id}`), `PATCH` na `/me/settings` odstranit.
Stav: core-app [ ] · projects-v1-app [x] (jiná oprava) · internship-v5-app [x] · evaluation-v1-app [x]
- internship-v5-app (2026-11-12, T-52, D-34): `/me/settings` jen `GET` se vzorem
  `requireAuthentication` + `handleError`, `PATCH` a `withAuth` odstraněny; test
  `tests/unit/meSettingsApi.test.ts`, živě `GET` bez přihlášení `401`, `PATCH` `405`.
- evaluation-v1-app (2026-11-17, T-87): totéž - `/me/settings` jen `GET`, `withAuth` smazán; test `S-37` v `tests/unit/apiAuthorization.test.ts`, e2e `tests/e2e/users.spec.ts` (`PATCH` 405, bez přihlášení 401). `PATCH` tu volal jen e2e test, UI ne.
- projects-v1-app (T-60, 2026-11-18): 500→401 půlka byla opravena dřív,
  mimo tenhle nález (commit `ce2e34c`, "add push notification preferences")
  - `withAuth` dnes `try`/`catch` + `handleError`, stejně jako `evaluation-v1-app`'s
  verze, ale `withAuth` samo zůstalo (na rozdíl od sesterských oprav; druhá
  appka tenhle HOC používá i pro `GET /api/v1/me/push-subscriptions`, jeho
  úplné odstranění by bylo o dost větší zásah). Druhá půlka (`allowAutoUpdate`
  self-service) opravena teď: `PATCH /api/v1/me/settings` ho už nepřijímá
  (`src/app/api/v1/me/settings/route.ts`) - appka na rozdíl od sester tenhle
  endpoint potřebuje dál pro skutečné self-service pole (`notifyByEmail`/
  `notifyByTeams`/`notifyByPush`/`sendActionNotifications`, `SettingsDrawer.tsx`
  z dřívějšího T-43), takže celý `PATCH` není kam zrušit. `allowAutoUpdate`
  zůstává měnitelné adminem přes `PUT /api/v1/users/[id]`. `tsc`/`vitest`
  (503/503)/`eslint` čisté. Živě neověřeno (401 scénář) - `next dev` v téhle
  relaci narazil na vestavěný bezpečnostní upgrade-reminder Next.js 16.4.2
  a zůstal viset v neinteraktivním pozadí bez TTY, ukončeno bez obnovení
  ověření.

### S-38 Kartový layout detailu (`DetailPageLayout`) jen v jedné appce (2026-11-15)
Popis: Není chyba, ale sdílená součást mimo šablonu. `projects-v1-app` má
`DetailPageLayout` (karty v mřížce na desktopu, záložky na mobilu) a
`ResponsiveStackedSections`; `internship-v5-app` ho přebírá kopií pro detail
firmy (D-49, T-66). Každá další kopie se bude rozcházet.
Místo: `../projects-v1-app/src/components/layouts/DetailPageLayout.tsx`,
`ResponsiveStackedSections.tsx`; kopie v `internship-v5-app`
`src/components/layouts/DetailPageLayout.tsx` (T-66).
Drobná chyba v `DetailPageLayout`: `padding` se skládá jako
`${theme.spacing[containerPy]}px` - pro `"md"` vznikne neplatné CSS
(`calc(...)px`) a odsazení se ignoruje; `internship-v5-app` předává
`containerPy={0}`. Při přesunu opravit (spacing bez `px`).
Oprava: návrh - přesunout obě komponenty do `core-app`
(`src/components/layouts/`) a v odvozených appkách kopii nahradit verzí
ze šablony.
Stav: core-app [x] · projects-v1-app [-] · internship-v5-app [ ] · evaluation-v1-app [-]
Opraveno v `core-app` (2026-11-26, T-8): `src/components/layouts/DetailPageLayout.tsx`
a `ResponsiveStackedSections.tsx`, včetně S-45 (`wide`, `intro`). Navíc
opraveno: `containerPy` přes Mantine `p` (dřív neplatné `calc(...)px`,
odsazení se zahodilo), `containerSize` skutečně omezí šířku (`Container`;
dřív se ignoroval - `projects-v1-app` ho předává na 3 stránkách),
`onTabChange` se volá při přepnutí záložky (dřív se ignoroval). Vnější
`Box` má `data-detail-layout`, karta `data-card-id`. Unit
`tests/unit/detailPageLayout.test.tsx` (mutací ověřeno, že bez oprav padá),
v prohlížeči 1440/1000/390 px. Při nahrazení kopie verzí ze šablony
pozor: `containerPy="md"` a `containerSize="xl"` začnou platit, takže se
na stránkách `projects-v1-app` objeví odsazení, které tam dosud nebylo.

### S-39 PDF dokumentu z prohlížeče ztrácí styly šablony a má světlý text (2026-11-16)
Popis: `DocumentDownloader` předává `html2pdf.js` celé HTML dokumentu
jako text. Knihovna ho sanitizuje DOMPurify, který vrací jen obsah
`<body>` - `<style>` z `<head>` šablony zmizí (písmo, velikosti, tabulky)
a text zdědí písmo a barvu appky; v tmavém motivu je v PDF světlý text.
Ověřeno v `internship-v5-app` (T-75): uživatel „v pdf je písmo nějak
světlé“; test s DOMPurify 3.4.18 potvrdil, že styly z hlavičky zmizí.
Místo: `../projects-v1-app/src/components/documents/DocumentDownloader.tsx`
(`buildPdfSafeHtml` + `dangerouslySetInnerHTML` do skrytého prvku a
`html2pdf().from(element)`; `buildPdfSafeHtml` vkládá styly do `</head>`,
které se v `innerHTML` prvku stejně neuplatní) - `core-app` a
`evaluation-v1-app` šablony dokumentů nemají.
Oprava (`internship-v5-app`, T-75, commit `3e00efb`): `src/components/documents/pdfSource.ts`
přesune `<style>` do těla a obalí obsah prvkem s `color:#000000;background:#ffffff`
(styl až uvnitř obalu, jinak ho parser přesune do `<head>`); test
`tests/unit/pdfSource.test.ts`. Pozn.: projects navíc vkládá hodnoty
s `noEscape: true` - v5 escapuje (D-56), viz S-40.
Stav: core-app [-] · projects-v1-app [x] (jiná příčina) · internship-v5-app [x] · evaluation-v1-app [-]
- internship-v5-app (2026-11-16, T-75): opraveno výše (commity `3e00efb`, `0f5fd2f`); v prohlížeči potvrdil uživatel („teď je to tmavé“).
- projects-v1-app (T-60, 2026-11-18): popsaná příčina (DOMPurify zahodí
  `<head>`) se tu přímo nereplikovala - ověřeno čtením `html2pdf.js`'s
  zdrojáku (`node_modules/html2pdf.js/dist/html2pdf.js`, `Worker.prototype.from`):
  DOMPurify sanitizaci dělá jen větev `case "string"`, appka ale volá
  `.from(element)` (DOM uzel přes `contentRef`), což jde do `case "element"`
  beze sanitizace. Při čtení kódu se ale našla příbuzná, reálná chyba mimo
  původní hlášení: `buildPdfSafeHtml`'s vlastní bezpečnostní styl (i styl
  šablony dokumentu) má holé selektory `html, body` - `<style>` element
  platí pro celý dokument bez ohledu na to, kam je v DOM zavěšený, takže
  by `html, body {background:#fff !important}` krátce přebarvilo
  skutečnou stránku appky (i tmavý motiv), ne jen skrytý `.pdfRenderRoot`
  obsah, po dobu generování PDF. Oprava: `pdfSourceHtml`/`scopeRootSelectors`
  (`src/components/documents/pdfSource.ts`) přenesené z `internship-v5-app`
  beze změny mechanismu, jen `buildPdfSafeHtml` nahrazeno - scopuje `html`/
  `body` na `.pdf-document` stejně jako tam. Test `tests/unit/pdfSource.test.ts`
  (bez DOMPurify assertions z originálu - tady se nepoužívá). `tsc`/`vitest`
  (503/503, 4 nové testy)/`eslint`/`next build` čisté. Skutečné vygenerování
  PDF v prohlížeči (potvrzení, že výsledný vzhled odpovídá) neověřeno -
  vyžaduje reálný projekt + session, `next dev` v týhle relaci navíc
  narazil na bezpečnostní upgrade-reminder (viz S-37 pozn.).

### S-40 Editor šablon dokumentů z `internship-v5-app` převzít do `projects-v1-app` (2026-11-16)
Popis: Není chyba, ale vylepšení, které uživatel chce převzít („tvůj
způsob editace šablon je hezčí, převezmeme ho i tam“). `internship-v5-app`
převzal šablony z projects a upravil je:
- katalog proměnných jako jediný zdroj (`src/libs/document-templating/catalog.ts`):
  nabídka ke vložení v editoru podle druhu dokumentu, vzorová data pro náhled,
  generovaná dokumentace `docs/templates.md` (test hlídá shodu);
- kontrola šablony nad stromem Handlebars (`analysis.ts`): chyba syntaxe s řádkem,
  varování u neznámé proměnné, `{{{ }}}` u obyčejné hodnoty a `{{ }}` u
  formátovaného textu; běží i v prohlížeči během psaní (bez `sanitize-html`
  v klientském balíku) a na serveru při uložení (`400` s řádkem);
- vykreslení s escapováním hodnot, sanitizací formátovaného textu a celého
  dokumentu, jen známé pomocné funkce (`knownHelpersOnly`), vlastní instance
  Handlebars (`TemplateEngine.ts`, D-56) - projects má `noEscape: true`;
- formulář na vlastní stránce s náhledem nad vzorovými daty v rámci `sandbox`,
  tisk přes skrytý rámec (bez vyskakovacího okna), HTML a PDF
  (`src/components/forms/DocumentTemplateForm.tsx`,
  `src/components/documents/DocumentDownloader.tsx`).
Místo: `internship-v5-app` T-15, T-74, T-75 (`src/libs/document-templating/*`,
`src/app/api/v1/document-templates/*`, `src/app/[lang]/dashboard/templates/*`);
v projects `src/libs/document-templating/*`, `src/components/forms/*TemplateForm.tsx`,
`src/components/documents/DocumentDownloader.tsx`.
Oprava: návrh - v projects nahradit engine a editor verzí z v5 s vlastním
katalogem proměnných (projekt, autor, role, kritéria) a převodem staré
syntaxe (`normalizeLegacySyntax`) zachovaným pro existující šablony; případně
obecnou část (analýza, sanitizace, `DocumentDownloader`) přesunout do `core-app`.
Stav: core-app [?] · projects-v1-app [ ] (naplánováno) · internship-v5-app [x] · evaluation-v1-app [-]
`projects-v1-app` (2026-11-18): rozhovor (`/discover-project`) zúžil
rozsah - jen UX vrstva (katalog proměnných, náhled, živá kontrola
syntaxe/proměnných) nad existujícím `TemplateEngine.ts`, beze změny
escapování (`noEscape: true` zůstává - vynucená zpětná kompatibilita
existujících šablon). Schváleno D-24, rozpad na T-61 až T-65 v
`TASKS.md`. Bezpečnostní vylepšení escapování zapsáno zvlášť do
`IDEAS.md` jako budoucí, oddělený krok. Ještě neimplementováno.

### S-41 Test `log-task-status.mjs` necht stderr dítěte propsat do výstupu `vitest run` (2026-11-18)
Popis: `tests/unit/taskStatusLog.test.ts`'s test "rejects tasks with
missing or duplicate status fields" záměrně vyrobí rozbitou fixturu
(nadpisy `## T-3`/`## T-4` bez/s duplicitním `Stav:`) a čeká pád
(`expect(() => runLogger(...)).toThrow()`). `runLogger`'s `execFileSync`
ale nemá `stdio` přepsané, takže stderr dítěte (ta očekávaná chybová
hláška, `log-task-status.mjs`'s `process.stderr.write`) se dědí přímo do
výstupu `vitest run` - vypadá to jako chyba v reálném `TASKS.md`, i když
test správně projde. Zjištěno v `projects-v1-app` (uživatel se zarazil
nad hláškou "Missing or invalid status for T-3" na začátku testovacího
výstupu).
Místo: `tests/unit/taskStatusLog.test.ts` (`runLogger`, řádek s
`execFileSync(process.execPath, [...])` bez `stdio`) - sousední `git()`
helper ve stejném souboru `stdio: "ignore"` už má, jen `runLogger` ho
postrádal. Appka, co `taskStatusLog.test.ts` přebrala 1:1 ze šablony
(S-32), má stejnou chybu.
Oprava (`projects-v1-app`, T-66, 2026-11-18): `runLogger` dostal
`stdio: "ignore"`. Ověřeno: `npx vitest run` (503/503, hlášky zmizely),
`npx tsc --noEmit -p .`, `npx eslint tests/unit/taskStatusLog.test.ts`
čisté. Přímo ověřeno i mimo test, že reálný `TASKS.md` je v pořádku
(`node scripts/log-task-status.mjs --source manual` → exit 0).
Stav: core-app [ ] · projects-v1-app [x] · internship-v5-app [?] · evaluation-v1-app [?]
>>>>>>> c3c16cefedeb31bde821230123983c8b7a96127e

### S-42 Hodnoty v e-mailových notifikacích se vkládají bez escapování (2026-11-21)
Popis: `sendEmailFromTemplate` dosazuje proměnné do HTML šablony e-mailu
prostým `html.replace(new RegExp(`{{${key}}}`, "g"), value)` bez escapování.
Hodnota s HTML (název projektu, jméno autora - zadávají je uživatelé) se
v e-mailu vykreslí jako HTML (vložený odkaz, obrázek, podvržený text
tlačítka). Klíč se navíc vkládá do regulárního výrazu neescapovaný.
Zjištěno v `internship-v5-app` při posouzení převzetí notifikací (IDEA-031).
Místo: `projects-v1-app` `src/libs/notifications/graphMailSender.ts:138`
a `:167` (BCC varianta).
Oprava: návrh - hodnoty escapovat (nebo šablony e-mailů vykreslovat
enginem dokumentů s escapováním, D-56 v `internship-v5-app`); test
s hodnotou `<a href=...>`.
Stav: core-app [-] · projects-v1-app [x] · internship-v5-app [-] (notifikace zatím nemá; při převzetí IDEA-031 bez této chyby) · evaluation-v1-app [-] (e-mailové notifikace nemá, 2026-12-03)
Opraveno v `projects-v1-app` (T-71, 2026-11-21): nové `escapeHtml()`
(escapuje `& < > " '` v hodnotě) a `escapeRegExp()` (escapuje klíč
šablony) v `graphMailSender.ts` - zapojeno do obou funkcí
(`sendEmailFromTemplate` i BCC varianta). `escapeHtml()` se použije na
VŠECHNY proměnné stejně, i na `{{projectUrl}}`/`{{projectsUrl}}`
vkládané do `href="..."` - escapování URL v uvozovkovaném HTML atributu
je bezpečné i korektní (nemění její význam), takže nebyl potřeba
výjimkový seznam "tyhle proměnné neescapovat". Test
`tests/unit/libs/notifications/graphMailSender.test.ts` (hodnota
s `<a href=...>`/`<img onerror=...>` v odeslaném HTML vyjde escapovaná,
URL s `&` v query stringu zůstane funkční odkaz). `tsc`/`vitest`
(551/551)/`eslint`/`next build` čisté. Živě proti skutečnému Microsoft
Graph API neověřeno (jen mockovaný klient - vyžaduje Service Principal
credentials a reálnou školní mailbox).

### S-43 Filtr Microsoft Graph skládaný z e-mailu bez escapování (2026-11-21)
Popis: `getUserIdByEmail` volá `/users?$filter=mail eq '${email}' or
userPrincipalName eq '${email}'` s adresou vloženou přímo do výrazu OData.
Adresa s apostrofem (`o'neil@...`) filtr rozbije a upravená hodnota může
filtr změnit (najít jiného uživatele = odeslat e-mail „jako“ jiná schránka).
Zjištěno v `internship-v5-app` při posouzení převzetí notifikací (IDEA-031).
Místo: `projects-v1-app` `src/libs/notifications/graphMailSender.ts`
(`getUserIdByEmail`).
Oprava: návrh - apostrof v hodnotě zdvojit (`'` → `''`, pravidlo OData)
a e-mail předem ověřit Zodem; lépe posílat z jedné pevné odesílací
schránky (`/users/{sender}/sendMail`) a příjemce do filtru nedávat vůbec.
Stav: core-app [-] · projects-v1-app [x] (nižší dopad, než popsáno) · internship-v5-app [-] (při převzetí IDEA-031 bez této chyby) · evaluation-v1-app [-] (Microsoft Graph nepoužívá, 2026-12-03)
Opraveno v `projects-v1-app` (T-71, 2026-11-21): nové
`escapeODataLiteral()` (`'` → `''`, pravidlo OData) v `getUserIdByEmail`.
**Pozor k popisu výš** - ověřeno čtením: `getUserIdByEmail` má v týhle
appce jediné volání, s `EMAIL_FROM_ADDRESS` (pevná env proměnná), ne
s uživatelským vstupem - "odeslat e-mail jako jiná schránka" scénář
tedy vyžadoval by útočníka s kontrolou nad serverovou env proměnnou,
ne běžného uživatele appky. Opraveno jako defense-in-depth/funkční
korektnost (env hodnota s apostrofem by filtr rozbila i bez útoku), ne
jako aktivně zneužitelná díra v týhle appce konkrétně - stojí za
ověření, jestli to u appky, co by tuhle funkci volala i s uživatelským
vstupem, platí jinak. Test v `tests/unit/libs/notifications/graphMailSender.test.ts`
(e-mail s apostrofem → `mail eq 'o''brien@...'`, ne rozbitý filtr).

### S-44 `@azure/identity` 4.13.3 táhne zranitelný `@azure/msal-node` (2026-11-22)
Popis: `npm audit --omit=dev` hlásí high GHSA-xcx6-jx8p-x3h5 (MSAL Node
authorization code flow může prozradit parametry endpointu útočníka) přes
`@azure/identity` 4.13.3 → `@azure/msal-node` <7.1.0. Appky Graph volají
přes client credentials (ne authorization code), takže dopad je malý, ale
audit je červený. Oprava je `@azure/identity` 4.14.1 (`msal-node` 7.2.x).
Pozor: 4.14.x táhne `open@11` → `powershell-utils` s pevnou cestou
k `powershell.exe`, na které Turbopack (`next build`) spadne panikou -
nutné `serverExternalPackages: ["@azure/identity"]` v `next.config.ts`.
Zjištěno v `internship-v5-app` při převzetí notifikací (T-90, D-67).
Místo: `projects-v1-app` `package.json` (`"@azure/identity": "4.13.3"`).
Oprava (`internship-v5-app`, T-90, 2026-11-22): `@azure/identity@4.14.1`
přesně + `serverExternalPackages`; audit zpět na 3 známé nálezy (Prisma
`effect`), `npx next build` prošel.
Stav: core-app [-] · projects-v1-app [ ] · internship-v5-app [x] · evaluation-v1-app [-] (`@azure/identity` nemá, 2026-12-03)

### S-45 `DetailPageLayout`: karta přes celou šířku a obsah mezi titulkem a kartami (2026-11-26)
Popis: Není chyba - rozšíření společné komponenty (návrh přesunu do šablony
je v S-38). `internship-v5-app` přidal u položky `wide?: boolean` (karta přes
všechny sloupce mřížky, `gridColumn: "1 / -1"`) a prop `intro?: ReactNode`
(obsah mezi titulkem a kartami, desktop i mobil - např. upozornění).
Výchozí chování beze změny.
Místo: `internship-v5-app` `src/components/layouts/DetailPageLayout.tsx`
(T-96, D-69); `projects-v1-app` stejný soubor.
Oprava: při přesunu do šablony (S-38) převzít obě volby; v projects podle potřeby.
Stav: core-app [x] · projects-v1-app [?] · internship-v5-app [x] · evaluation-v1-app [-]
Opraveno v `core-app` (2026-11-26, T-8): obě volby převzaty beze změny
API, viz poznámka u S-38.

### S-46 Next.js 16.0.0–16.4.4 má středně závažné zranitelnosti (2026-11-26)
Popis: `npm audit` hlásí pro `next >=16.0.0 <=16.4.4` sedm středně
závažných zranitelností - mj. obejití odmítnutí SVG v optimalizaci obrázků
([GHSA-7qx7-33qx-rqx2](https://github.com/advisories/GHSA-7qx7-33qx-rqx2);
šablona kreslí logo přes `next/image` ze SVG), únik HttpOnly cookie na
Edge routách
([GHSA-f3mh-rxg3-f5g2](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2))
a injekce odpovědí v self-hosted provozu
([GHSA-pc58-hwjq-p385](https://github.com/advisories/GHSA-pc58-hwjq-p385)).
Next.js CLI kvůli tomu teď poprvé zastaví `next build` i `next dev`
s `SecurityFatalError`; opakované spuštění projde.
Místo: `package.json` (`next`, `eslint-config-next`) - `core-app` má
16.4.2 (ověřeno v `node_modules`), ostatní ověřit.
Oprava: zatím žádná - nalezeno při T-8 mimo jeho rozsah. Návrh: `next`
a `eslint-config-next` na ≥16.4.5 (k 2026-11-26 dostupná 16.4.6), spodní
hranici v `package.json` zvednout, ověřit nainstalovanou verzi, `npm audit
--omit=dev`, tsc, vitest, `next build`.
Stav: core-app [ ] · projects-v1-app [?] · internship-v5-app [?] · evaluation-v1-app [x]
- evaluation-v1-app (2026-11-17, T-87): `next` a `eslint-config-next` 16.4.6, `npm audit --omit=dev` 0 nálezů, celá e2e a `next build` zelené.

### S-47 `records.mjs` nezná archiv úkolů ani písmenná ID kritérií (2026-12-03)
Popis: odvozené appky převzaly `scripts/records.mjs` (D-16) a musely ho
rozšířit: `internship-v5-app` drží hotové úkoly v `TASKS-archive.md` (jeho
D-72) a kritéria má s písmennou předponou (`AC-I4`). Bez úprav nástroj
archivované úkoly nevidí a odkazy do archivu hlásí jako chybné.
Místo: `scripts/records.mjs`, `tests/unit/records.test.ts`.
Oprava: návrh - převzít rozšíření z `internship-v5-app` (T-119): volitelný
`TASK_ARCHIVE`, čtení úkolů z obou souborů, pravidla „hotový úkol patří do
archivu“ a „archiv drží jen hotové“, kontrola, že odkaz míří do souboru, kde
úkol je, a regulární výrazy `AC-[A-Z]*\d+`. Konstanty schválení zůstávají
v každé appce vlastní.
Stav: core-app [ ] · projects-v1-app [?] · internship-v5-app [x] · evaluation-v1-app [x]
- evaluation-v1-app (2026-12-03, T-95, D-40): jiná rozšíření - archiv úkolů ani písmenná AC nemá, ale úkoly píše `### T-N Název` pod etapami a má ID s písmenem (`T-6a`); skript čte `^#{2,3} T-\d+[a-z]?`, název z nadpisu, `Hotovo (datum)` kdekoli v záznamu a volitelný `scripts/records.config.json` (prahy schválení D-29/D-39, staré úkoly do T-94 jen se `Stav`). Návrh pro šablonu: konfigurace místo konstant, aby šel skript převzít beze změny; testy `records.mjs in evaluation-v1-app format` v `tests/unit/records.test.ts`.

### S-48 `agentDocs.test.ts` odmítá úkol ve stavu akceptace (2026-12-03)
Popis: test „keeps task IDs … with explicit task names“ chce u každého úkolu
bez `Stav: [x]` řádek `- nazev:`. Ověřený úkol čekající na člověka (D-16,
T-12: `Stav: [~]` s textem `Hotovo (…)`, `records.mjs` ho ukáže jako
`akceptace`) ho ale nemá, takže první úkol v akceptaci shodí testy.
Nalezeno v `internship-v5-app` (T-120).
Místo: `tests/unit/agentDocs.test.ts`.
Oprava: pro `Stav: [~]` začínající `Hotovo (` vyžadovat tvar
`Hotovo (RRRR-MM-DD): …` místo `- nazev:` (v `internship-v5-app` hotovo).
Stav: core-app [ ] · projects-v1-app [?] · internship-v5-app [x] · evaluation-v1-app [-] (`agentDocs.test.ts` nemá; `agentRules.test.ts` `- nazev:` nevyžaduje, 2026-12-03)

### S-49 `Permissions-Policy` zakazuje zápis do schránky (2026-12-15)
Popis: hlavička v `next.config.ts` obsahuje `clipboard-write=()`, takže
prohlížeč zakáže `navigator.clipboard.writeText` i na vlastní doméně a
tlačítka „Kopírovat“ (Mantine `CopyButton`) tiše nic nezkopírují. Nalezeno
v `internship-v5-app` (T-156) na produkci; v šabloně stejný řetězec.
Místo: `next.config.ts` (hlavička `Permissions-Policy`) - `core-app`,
odvozené repozitáře neověřeny.
Oprava: `clipboard-write=(self)` (v `internship-v5-app` hotovo, ověřeno
hlavičkou na `next start`).
Stav: core-app [ ] · projects-v1-app [?] · internship-v5-app [x] · evaluation-v1-app [?]
