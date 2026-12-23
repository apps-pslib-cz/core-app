# Rozhodnutí (DECISIONS)

Důležitá rozhodnutí a jejich důvod — proč je kód takový, jaký je, ne co
dělá (to už říká kód sám). Podle metodiky v
`dev_notes/agentic-engineering.md` (kapitola 4.6) — zápisy níže zachycují
rozhodnutí, která by za měsíc bez záznamu nikdo nedokázal vysvětlit, a
hrozí tak, že je někdo v dobré víře "opraví" zpátky.

Číslováno chronologicky podle data rozhodnutí, ne podle důležitosti.

## Index

Generuje `node scripts/records.mjs index --write`; ručně se neupravuje a test
hlídá, že není zastaralý. Jednotlivý záznam vypíše
`node scripts/records.mjs show D-12`.

<!-- records:index:start -->
| ID | Název | Datum |
| --- | --- | --- |
| D-1 | Role appky jsou obecný `string[]` | – |
| D-2 | `@tanstack/react-query` je nový standard pro fetch/mutaci jedné entity, DataTable zůstává samostatně | 2026-10-11 |
| D-3 | Pozvání a hromadný import uživatelů nejsou součástí šablony | 2026-10-11 |
| D-4 | Profil a role při přihlášení z `/connect/userinfo`, ne z admin API | 2026-10-12 |
| D-5 | Schéma se zakládá migracemi, ne `db push` | 2026-10-12 |
| D-6 | Bezpečnostní HTTP hlavičky a CSP s nonce | 2026-10-18 |
| D-7 | PWA jen jako instalovatelnost, bez service workeru | 2026-10-19 |
| D-8 | Společný layout s hlavním menu a hlavička zhušťovaná podle šířky | 2026-10-26 |
| D-9 | Společné instrukce a přenositelné skills | 2026-11-02 |
| D-10 | Automatický log změn stavů úkolů | 2026-11-02 |
| D-11 | Větev pro každý úkol, šablona jako centrum odvozených repozitářů | 2026-11-03 |
| D-12 | Vynucení hranic agenta v Claude Code | 2026-11-04 |
| D-13 | Úrovně modelů, jazyk instrukcí a převzetí postupů ze starter kitu | 2026-11-05 |
| D-14 | Příkazy pro Copilot jako tenké obaly | 2026-11-05 |
| D-15 | AGENTS.md anglicky | 2026-11-05 |
| D-16 | Evidence se čte po záznamech; z kitu se přebírá nástroj záznamů, akceptace a strukturované schválení | 2026-12-01 |
| D-17 | Instrukce pro Opus 5.6 a Sonnet 5.6: méně delegování, effort, jedna plná sada testů | 2026-12-23 |
<!-- records:index:end -->

## D-1 Role appky jsou obecný `string[]`
Rozhodnutí: `User.roles` je Postgres `string[]` a appka si vlastní role
definuje jako konstanty v `src/types/roles.ts` (`APP_ROLES`, výchozí
`admin`/`member`), ne jako pevný enum rolí zadrátovaný do Prisma
schématu, jak to měla původní appka, ze které šablona vznikla.

Důvod: šablona je základ pro appky s různými potřebami rolí (další dvě
plánované appky nemusí potřebovat stejnou trojici jako správa
dlouhodobých prací) — nová role nebo appka s jinými rolemi by jinak
vyžadovala Prisma migraci, ne jen úpravu konstanty.

Důsledek: `ROLE_HIERARCHY`/`ROLE_CLAIMS` v `src/types/roles.ts` jsou
místo, kde konkrétní appka role přejmenuje/rozšíří — ne migrace databáze.
`RoleChecker.hasRoleOrHigher` je jediný správný způsob kontroly hierarchie,
ruční `user.roles.includes(...)` bez ohledu na hierarchii je regrese ke
vzoru, který se v původní appce už jednou ukázal jako chybný.

## D-2 `@tanstack/react-query` je nový standard pro fetch/mutaci jedné entity, DataTable zůstává samostatně (2026-10-11)

Rozhodnutí: appky postavené na šabloně mají k dispozici
`@tanstack/react-query` (`QueryProvider` v root layoutu) jako výchozí
vzor pro detail/editaci/vytvoření/mazání jedné entity, místo ručního
`useState(data/loading/error)` + `fetch` v `useEffect`, jak to dělala
původní appka všude. `DataTable`'s vlastní list-fetching (server-side sort/filter/
pagination přes `dataFetcher`) se React Query **nenahrazuje** — zůstává
na svém vlastním `onMountRefresh`/`tableRefreshRef` mechanismu.

Důvod: DataTable řeší jiný problém (sort/filter/pagination synchronizované
s URL) než jednoduchý fetch jedné entity — React Query by musel buď
duplikovat tenhle stav ve vlastním klíči, nebo by DataTable musela ztratit
svou současnou kontrolu nad URL. Nahrazovat fungující, dobře zavedený
mechanismus novou závislostí bez konkrétního problému, který řeší, by
bylo zbytečné riziko bez přínosu.

Důsledek: nová entita vedle `DataTable` (detail, create/edit formulář,
samostatná mutace) jde přes `src/hooks/queries/<entita>.ts`
(`useQuery`/`useMutation` + `invalidateQueries`), viz skill
`nextjs-tanstack-query-conventions`. Mutace, co se dotýká viditelného
řádku v tabulce, musí stále zavolat `tableRefreshRef.current?.()` —
`invalidateQueries` samo o sobě tabulku nerefreshne.

## D-3 Pozvání a hromadný import uživatelů nejsou součástí šablony (2026-10-11)

Rozhodnutí: pozvání uživatelů (`/users/invite`), hromadný import
(`/users/import`) ani podkladová API (`/api/v1/users/invite`,
`/api/v1/oauth/users`) nejsou v šabloně vůbec — ani jako neaktivní kostra.

Důvod: obě funkce řeší specifický scénář jedné appky (hromadné zavedení
studentů a hodnotitelů na začátku školního roku, propojené se SharePoint
zjišťováním Entra ID) — výslovné rozhodnutí uživatele („Odstranit
z core-app“) při prvním zprovoznění šablony, ne jen dočasné odložení.

Důsledek: appka postavená na šabloně, která tuhle funkci potřebuje, ji
staví podle vlastních potřeb — v šabloně po ní nezůstal žádný odkaz ani
mrtvý kód k navázání.

## D-4 Profil a role při přihlášení z `/connect/userinfo`, ne z admin API (2026-10-12)

Rozhodnutí: provider `DuendeIdentityServer6` má `idToken: false`
(`withUserinfoProfile` v `src/libs/auth.ts`), takže Auth.js načte profil
z `/connect/userinfo` a ověří shodu `sub` s ID tokenem. Claimy normalizuje
a validuje (Zod) `src/libs/oauthProfile.ts`. `provider.profile()` vrací
i role a jméno, takže je adaptér uloží už při založení nového uživatele.
Callback `session` bere data z parametru `user` (database session),
nedohledává uživatele podle e-mailu. `syncUserProfile` doplní e-mail,
pokud v DB chybí. Přihlášení admin API OAuth serveru (`client_credentials`
+ `IdentityServerApi`) nepoužívá.

Důvod: chyby nalezené v odvozené appce. Duende do ID tokenu standardně nedává e-mail, jméno ani
vlastní claimy. Bez oprávnění na admin API se tak uživatel uložil bez
rolí, e-mailu a jména, nový uživatel dostal role až při druhém
přihlášení a uživatel bez e-mailu je nedostal do session nikdy. Chyba se
jen zalogovala, přihlášení navenek prošlo. Šablona nemá pro samotné
přihlášení vyžadovat oprávnění číst všechny uživatele OAuth serveru.

Důsledek: role se berou jen z claimů userinfo, proto appka musí mít
nastavený `AUTH_DUENDE_IDENTITY_SERVER6_SCOPE` se svým scope (S-1).
Přihlášení už nedeaktivuje bývalé studenty/učitele (to dělala admin-API
záloha). Tuhle práci dělá ruční synchronizace
`/api/v1/users/sync-active`, která admin API dál používá a je volitelná.
Appka, která ji nepotřebuje, ji může odstranit spolu
s `getOAuthServiceCredentials`/`fetchOAuthRoleSnapshot`. Výstup
`profile()` smí obsahovat jen sloupce modelu `User`, jinak adaptér shodí
první přihlášení. Hlídá to `tests/unit/oauthProfile.test.ts`.

## D-5 Schéma se zakládá migracemi, ne `db push` (2026-10-12)

Rozhodnutí: šablona má první migraci `prisma/migrations/20261012000000_init`
se svým schématem. README radí `prisma migrate deploy`, nové změny
schématu jdou přes `prisma migrate dev`.

Důvod: `docs/deployment.md` a `scripts/README.md` při nasazení spouští
`prisma migrate deploy`, který bez migrací nic nevytvoří. Produkční DB
by zůstala bez tabulek (nalezeno při prvním nasazení odvozené appky).

Důsledek: appka postavená na šabloně dostane migraci `init` a na ni
navazuje vlastními migracemi.

## D-6 Bezpečnostní HTTP hlavičky a CSP s nonce (2026-10-18)

Rozhodnutí: `next.config.ts` vypíná `X-Powered-By` a všem routám posílá
`Referrer-Policy`, `Permissions-Policy` a `X-Content-Type-Options`.
`src/proxy.ts` posílá na stránky `Content-Security-Policy` s nonce
vygenerovaným pro každý request (`src/libs/csp.ts`). `script-src` je bez
`'unsafe-inline'`, `style-src` ho mít musí kvůli Mantine. Nonce jde do
layoutu přes `x-nonce` a dostávají ho `<Script>` tagy analytiky. Domény
Umami/GA/Clarity se do `connect-src`/`img-src` přidávají, jen když je daná
analytika v `.env` zapnutá. `public/.well-known/security.txt` (RFC 9116)
a matcher proxy vyjímá `.well-known`, jinak by ho přesměroval pod `/cs`.

Důvod: pentest školních systémů (2026-09, nálezy 6.3.3, 6.4.1–6.4.8,
6.5.3). Oprava vychází z odvozené appky, kde vznikla nejdřív, se dvěma
rozdíly. CSP je i v request hlavičce,
jak to popisuje návod Next.js. `upgrade-insecure-requests` se posílá jen pro
request, který přišel přes HTTPS (přímo nebo podle `x-forwarded-proto`).
Na HTTP serveru totiž přepíše i interní navigaci a prefetch na
`https://` a přechody mezi stránkami selžou (`ERR_SSL_PROTOCOL_ERROR`,
ověřeno v prohlížeči proti `next start`).

Důsledek: nonce funguje jen na dynamicky renderovaných stránkách. Root
layout čte `headers()`, takže to v šabloně platí pro všechny. Nová
externí služba (obrázky, API volané z prohlížeče, vložené skripty) musí
přidat svou doménu do `buildCsp`, jinak ji prohlížeč zablokuje. Appka na
šabloně si v `security.txt` nastaví svůj kontakt a jednou ročně obnoví
`Expires`.

## D-7 PWA jen jako instalovatelnost, bez service workeru (2026-10-19)

Rozhodnutí: šablona má Web App Manifest (`src/app/manifest.ts`, z
`appConfig`), ikony v `public/icons` (generuje
`scripts/generate-pwa-icons.mjs`) a `appleWebApp` meta tagy pro iOS.
Service worker, offline cache ani push notifikace nemá. Proxy vynechává
`manifest.webmanifest` z jazykového přesměrování.

Důvod: zadání uživatele - stačí instalovatelnost, notifikace ne
(Web Push má jen odvozená appka, která ho potřebuje). Chrome ani
Safari service worker pro instalaci nevyžadují, takže odpadne i výjimka
`worker-src` v CSP. Maskable ikony jsou samostatné soubory s bezpečným okrajem, protože Android maskable ikonu
ořízne do kruhu.

Důsledek: appka, která bude chtít push notifikace nebo offline režim,
doplní service worker (`public/sw.js`) a navazující kód. Musí pak
přidat `sw.js` do výjimek matcheru v `src/proxy.ts` a `worker-src 'self'`
do `buildCsp`. Instalovatelnost hlídá `tests/unit/manifest.test.ts`
(ikony z manifestu musí existovat a mít deklarovanou velikost).

## D-8 Společný layout s hlavním menu a hlavička zhušťovaná podle šířky (2026-10-26)

Rozhodnutí: veřejná část i administrace používají `AppLayout`
(`src/components/AppLayout.tsx`). Hlavní menu (`MainNavigation`) je vždy
v hlavičce a položky se ukazují podle role. Administrace k němu přidá
postranní menu podsekcí (`DashboardNavigation`), skupina „Domů“ z něj
odpadla. Hlavička se zhušťuje podle naměřené šířky obsahu
(`src/libs/headerFit.ts`: plná → kompaktní uživatelská sekce → šuplík), ne
podle pevného breakpointu. Šuplík obsahuje hlavní menu a pod ním podsekce,
pokud postranní menu není vidět. Postranní menu se ukazuje od 48em
(Mantine `sm`), stejně jako končí mobil. Odkazy v obou menu nesou jazyk
aktuální stránky (`localizedHref`).

Důvod: převzato z odvozené appky. Šablona dřív neměla hlavní menu a mezi
768 a 992 px byly podsekce administrace nedostupné (postranní menu skryté
od `md`, šuplík až pod 768 px). Při ověření se našly dvě další chyby.
S krátkým menu
šablony zůstávala hlavička pod 768 px bez burgeru, takže podsekce zase
nebyly dostupné. Odkazy menu bez jazyka přepínaly anglicky prohlížejícího
uživatele zpět do češtiny.

Důsledek: appka postavená na šabloně přidá své sekce do `ITEMS`
v `MainNavigation.tsx` (popisky do `nav` ve slovnících) a podsekce do
`dashboardMenuStructure`. Vlastní sekce s podstránkami použije
`<AppLayout sidebar={...}>`. Na hlavičce nic dalšího nastavovat nemusí,
zhuštění se přizpůsobí délce menu i jménu uživatele.

## D-9 Společné instrukce a přenositelné skills (2026-11-02)
Rozhodnutí: `AGENTS.md` je jediný zdroj společných instrukcí pro Claude Code,
GitHub Copilot a Codex; `CLAUDE.md` zůstává jen jako import. Skills jsou
kanonicky v `.agents/skills`. Protože Claude Code používá nativní cestu
`.claude/skills`, tato cesta je generované zrcadlo, ne druhé místo pro
ruční úpravy.

Důvod: kopírované instrukce se rozcházejí a každý nástroj má jiné nativní
cesty. Otevřený formát Agent Skills umožňuje Copilotu a Codexu sdílet stejný
obsah; Claude Code vyžaduje svoji projektovou cestu. Symlinky nejsou pro
Windows spolehlivou náhradou.

Důsledek: nové společné skills patří do `.agents/skills` a zrcadlo se
aktualizuje příkazem `npm run agent:skills:sync`. `npm run agent:skills:check`
ověřuje obsahovou shodu a metadata. Nativní agent definice zůstávají
nástrojově specifické; jejich sjednocení je mimo tento úkol.

Schválení: uživatel v chatu dne 2026-11-02.

## D-10 Automatický log změn stavů úkolů (2026-11-02)
Rozhodnutí: změny `Stav` v `TASKS.md` se zaznamenávají do kořenového
`LOGS.md` skriptem `scripts/log-task-status.mjs`. Hooky Claude Code, GitHub
Copilotu a Codexu volají tentýž skript. Záznam obsahuje jen čas, task ID,
předchozí/nový stav a zdroj, který změnu zjistil.

Důvod: strukturovaná historie pomáhá předávat rozpracovanou práci mezi agenty
a relacemi, aniž by se do repozitáře kopírovaly celé konverzace, potenciálně
citlivé vstupy nebo výstupy nástrojů.

Důsledek: log je automaticky generovaný a nesmí se upravovat ručně. Není
schválením rozsahu, důkazem splnění AC ani náhradou `TASKS.md`, `DECISIONS.md`
nebo testů. Copilot hooky ve VS Code jsou ve Preview; Codex před spuštěním
projektových hooků vyžaduje jejich kontrolu a důvěru.

Schválení: uživatel v chatu dne 2026-11-02.

## D-11 Větev pro každý úkol, šablona jako centrum odvozených repozitářů (2026-11-03)
Rozhodnutí: agent při samostatné práci na úkolu založí větev
`task/T-N-kratky-popis` a commituje jen do ní. Do hlavní větve slučuje
(`git merge --no-ff`) až po úspěšných kontrolách a výslovném souhlasu
uživatele, jinak ho jen vyzve. Push a přepis historie zůstávají jen na
pokyn. Evidence chyb sdílených s odvozenými repozitáři je jediná,
v `SISTER-REPOS.md` této šablony; odvozené repozitáře na ni odkazují.
Živé dokumenty, skills a kód šablony nejmenují konkrétní projekty (hlídá
`tests/unit/agentDocs.test.ts`). Stavový log bere předchozí stav úkolu
z `HEAD:TASKS.md` a zapisuje jen necommitnutou změnu; `LOGS.md` se
slučuje metodou `merge=union`. Claude hook navíc běží po Edit/Write.

Důvod: metodika (práce ve větvi, malé commity) odporovala zákazu commitů
v `AGENTS.md`. Oponentura T-1 ukázala, že log stavů by s větvemi
zapisoval falešné přechody při `checkout`/`pull`/`merge` a `LOGS.md` by
konfliktoval při každém merge (ověřeno: bez `merge=union` konflikt).
Šablona má být odrazovým můstkem, ne pokračováním jednoho projektu.

Důsledek: hlavní větev mění jen merge schválený uživatelem. Mnohokrokový
necommitnutý přechod se v logu zapíše jako přechod z commitnutého stavu
(mezikroky bez commitu se nezachytí). Nová appka na šabloně se zapíše do
tabulky v `SISTER-REPOS.md`.

Schválení: uživatel v chatu dne 2026-11-03.

## D-12 Vynucení hranic agenta v Claude Code (2026-11-04)
Rozhodnutí: Pravidla z `AGENTS.md`, která mají platit bezvýjimečně, drží v Claude Code mechanismus, ne jen text. `.claude/settings.json` zakazuje čtení `.env` souborů (mimo `.env.example`) a ruční úpravy `src/generated` a `prisma/migrations`; `git push`, `merge`, `reset`, `rebase`, `commit --amend` a `branch -D` vyžadují potvrzení. Hook `scripts/guard-main-branch.mjs` (PreToolUse, `Bash`) zablokuje `git commit`, který by skončil na `main`/`master`.

Důvod: Metodika (kapitola 5) i `CONVENTIONS.md` říkají, že psané pravidlo agenta jen nasměruje a zastavit ho musí kontrola. Jediné hooky v projektu ale jen zapisovaly log. Zákaz commitu do hlavní větve, push a ruční zásahy do migrací držel pouze text, který agent v dlouhé relaci může přehlédnout.

Důsledek: Platí jen v Claude Code. Copilot a Codex jsou kryty jen textem (IDEA-004); hooky nejsou mezi nástroji přenositelné (příloha A metodiky). Zákaz čtení `.env` se týká nástroje Read, ne `cat` v shellu, takže to není sandbox. Hook je záměrně "fail open" (vlastní chyba nezablokuje práci) a obejít ho jde skriptem, který commit provede sám. Potvrzení u `git merge` je záměr: slučování do hlavní větve zůstává rozhodnutím člověka (D-11). Hook má jednotkové testy (AC-12); že pravidla `permissions` fungují v běžícím Claude Code, ověřuje ručně AC-13.

Schválení: uživatel v chatu dne 2026-11-04 (pokyn "rovnou oprav core-app" po revizi šablony).

## D-13 Úrovně modelů, jazyk instrukcí a převzetí postupů ze starter kitu (2026-11-05)
Rozhodnutí: (1) Netriviální práce má v Claude Code vstupní příkazy
`/discover-project`, `/plan-increment` a `/work-task` (`.claude/commands/`).
(2) Úkol nese pole `Model:` (`silny` | `stredni` | `lehky`), výchozí podle
třídy rizika (A lehký, B střední, C a D silný); analýzu, plán a review dělá
silný model, rutinu úkolu subagent `task-executor` (`sonnet`, při volání lze
přepsat na `haiku`). Hlavní agent po delegaci diff i kontroly ověřuje sám.
(3) Jazyk: s člověkem česky; příkazy, definice agentů a nový `AGENT-NOTES.md`
(jen přidávaný, `merge=union`) anglicky; rozhodnutí, důkazy a předání česky.
(4) `PROJECT.md` drží fázi, aktivní přírůstek a otevřené otázky `Q-N`; bod
pokračování zůstává v záznamu úkolu. (5) `AGENTS.md` rozlišuje druhy souhlasu
a stavy implementováno / ověřeno / akceptováno a zakazuje řešit novou potřebu
úpravou `SPEC.md`.

Důvod: Revize kolegova starter kitu (Claude Code varianta) ukázala hodnotné
postupy, které šablona nemá: příkazy jako deterministický vstup, soubor se
stavem projektu, oddělené druhy souhlasu a důkazu. Dělba modelů a anglické
poznámky v kitu nejsou; vychází z toho, že malý, přesně zadaný úkol zvládne
levnější model, pokud plán napsal silný. Anglické instrukce jsou kratší a
přesnější, ale to, z čeho se hodnotí podíl studenta a AI, zůstává česky.

Důsledek: Platí jen v Claude Code (příkazy, agent, `model:`); Copilot a
Codex zůstávají na textu (IDEA-007). `AGENTS.md` je dosud celý česky, takže
se úspora tokenů projeví až po jeho případném překladu (IDEA-006); úspora
nebyla měřena. Správnost příkazů v běžícím Claude Code ověřuje ručně AC-19.
Přenos stavu do `PROJECT.md` se z kitu záměrně nepřebral (konflikty ve
větvích úkolů), stavy úkolů zůstávají `[ ] [~] [!] [x]`, aby je četl hook.

Schválení: plán (příkazy a `PROJECT.md`, souhlasy a důkaz v `AGENTS.md`,
úrovně modelů a jazyk jako nové rozhodnutí, testy) schválil uživatel v chatu
dne 2026-11-05 pokynem „S plánem souhlasím, zapracuj, co jde“. Konkrétní
znění D-13 projde kontrolou při merge.

## D-14 Příkazy pro Copilot jako tenké obaly (2026-11-05)
Rozhodnutí: Pro GitHub Copilot ve VS Code existují `.github/prompts/discover-project.prompt.md`, `plan-increment.prompt.md` a `work-task.prompt.md`. Jsou to tenké obaly (frontmatter `description`, `agent: agent`, `argument-hint`, `tools` + krátké mapování nástrojů), které odkazují na `.claude/commands/<název>.md` jako jediný zdroj postupu; postup se nekopíruje. Delegáta `task-executor` Copilot čte přímo z `.claude/agents/` (VS Code podporuje formát Claude agentů) a volá ho přes `runSubagent`. Model obal nepřipíná, vybírá ho člověk v pickeru.

Důvod: Kopie postupu do dvou nástrojů by se rozešla (stejný problém řeší skills zrcadlem). Obal drží jen to, co je nástrojově specifické. ID modelů v Copilotu závisí na tarifu a mění se, takže pevné `model:` by se rozbilo; úroveň modelu zůstává pravidlem v `AGENTS.md` a v poli `Model:` úkolu.

Důsledek: Test hlídá, že obaly existují, mají stejný popis jako Claude příkaz a odkazují na existující zdroj. Názvy nástrojů v `tools` (`read`, `edit`, `search`, `execute`, `agent`) pocházejí z dokumentace custom agentů; že je prompt files ve VS Code přijmou beze změny a že `runSubagent` s `task-executor` funguje, ověřuje ručně AC-21. Copilot dál nemá vynucená oprávnění (IDEA-004). Codex zůstává bez příkazů.

Schválení: uživatel v chatu dne 2026-11-05 (pokyn „dodělej příkazy pro Copilot“). Znění D-14 projde kontrolou při merge.

## D-15 AGENTS.md anglicky (2026-11-05)
Rozhodnutí: Načítaný `AGENTS.md` je celý anglicky, včetně názvů sekcí (Risk class, Task branch, Entry workflows, Consent and evidence, Model tiers and language, Constraints, Output). Česky zůstávají názvy polí a značek, na které odkazují záznamy (`Riziko:`, `Model:`, `Schválení:`), české štítky shrnutí pro člověka (Co se změnilo / Jak jsem to ověřil / Co není ověřeno), `CONVENTIONS.md`, metodika a evidence. Pravidlo, že agent s člověkem mluví česky, platí dál. Odkazy na sekce v příkazech, obalech pro Copilot, skillu, testech, hooku a `CONVENTIONS.md` jsou přejmenované. Doplňuje D-13 (anglické instrukce pro stroje).

Důvod: Soubor se načítá v každé relaci a angličtina bývá pro model kratší v tokenech a přesnější. Výuková a hodnotitelná část zůstala česky: metodika, rozhodnutí, důkazy a předání.

Důsledek: Úspora tokenů nebyla změřena (tokenizér nebyl v prostředí dostupný); počet bajtů ani řádků ji neukazuje. Změřit ji lze v Claude Code příkazem `/context` (řádek s paměťovými soubory) na větvi před a po (IDEA-008). Historické záznamy (D-12, T-3, `SISTER-REPOS.md`) odkazují na staré české názvy sekcí a zůstávají beze změny. Odvozené repozitáře s vlastním `AGENTS.md` se tím nemění; přenos je samostatný záznam v `SISTER-REPOS.md`. Test hlídá, že v `AGENTS.md` mimo kód, uvozovky a české štítky nezůstala česká próza.

Schválení: uživatel v chatu dne 2026-11-05 („můžeme přeložit AGENTS do angličtiny“). Znění D-15 projde kontrolou při merge.

## D-16 Evidence se čte po záznamech; z kitu se přebírá nástroj záznamů, akceptace a strukturované schválení (2026-12-01)
Rozhodnutí: (1) `scripts/records.mjs` (`overview`, `show`, `check`, `index`) je způsob, jak příkazy čtou `D-N`, `T-N`, `AC-N`, `Q-N` a `IDEA-N`; celé soubory se čtou jen při zápisu. (2) `DECISIONS.md` má nahoře generovaný index, starší záznamy zůstávají beze změny. (3) `check` běží jako vitest test a hlídá i aktuálnost indexu. (4) `/accept-task` doplňuje krok akceptace; úkol dostane řádek `Akceptace`. (5) Schválení D-16 a novějších má pole Rozsah, Revize, Schválil a Datum; D-1 až D-15 mají volný text. (6) `scripts/context-budget.mjs` měří bajty načtené příkazy a test hlídá limit. (7) `.claude/settings.json` předschvaluje jen čtecí příkazy `records.mjs` (`overview`, `show`, `check`).

Důvod: Příkazy četly celé `DECISIONS.md` (21 KB), `SPEC.md` a `TASKS.md`, ačkoli potřebují jen několik záznamů; `/plan-increment` načítal před první akcí zhruba 58 KB a `/work-task` zhruba 57 KB. Starter kit řeší stejný problém přehledem záznamů a kontrolou evidence, ale v PowerShellu a s hookem při každém volání nástroje; tady je to Node skript jako ostatní, bez nového hooku. Chyběl také krok akceptace stavu `[~]` a strukturovaný záznam schválení.

Důsledek: Platí pro všechny nástroje, které umí spustit `node`; předschválení platí jen v Claude Code. Index v `DECISIONS.md` se po přidání rozhodnutí regeneruje (`node scripts/records.mjs index --write`), jinak test selže. Bajty nejsou tokeny; úsporu v tokenech měří `/context` (IDEA-008). Příkazy a `allow` v běžícím Claude Code ověřuje ručně AC-27. Přenos do odvozených repozitářů je samostatný krok po vyzkoušení.

Schválení:
- Rozsah: T-9 až T-12 (měření kontextu, nástroj záznamů, zeštíhlení příkazů, `/accept-task` se strukturovaným schválením) a předschválení čtecích příkazů `records.mjs` v `.claude/settings.json`; přenos do odvozených repozitářů (T-13) mimo rozsah.
- Revize: plán předložený v chatu 2026-12-01; implementace ve větvích `task/T-9-kontext-rozpocet` až `task/T-12-…`
- Schválil: Michal (uživatel v chatu)
- Datum: 2026-12-01

## D-17 Instrukce pro Opus 5.6 a Sonnet 5.6: méně delegování, effort, jedna plná sada testů (2026-12-23)
Rozhodnutí: Upravuje D-13. (1) Výchozí je, že úkol dělá model relace sám; subagentovi `task-executor` se předává jen větší, samostatně zadaný úkol třídy A/B. Pole `Model:` a mapování úrovní na `opus`, `sonnet`, `haiku` zůstávají, určují model pro případ delegování. (2) Effort se nastavuje v hlavičce tam, kde na něm záleží: `/plan-increment` a `nextjs-app-reviewer` `high`, `task-executor` `medium`. (3) Během práce se spouští jen cílená kontrola, plná sada jednou před předáním a jen hlavním agentem. (4) `nextjs-app-reviewer` volá `/work-task` jen u třídy C a u změn API nebo autorizace; reviewer nemá nástroje pro zápis ani shell a hlásí všechny nálezy se závažností a jistotou, filtruje až hlavní agent. (5) `/discover-project`, `/plan-increment` a `/accept-task` spouští jen člověk (`disable-model-invocation: true`). (6) `allowed-tools` se chápe jako předschválení, ne omezení.

Důvod: Doporučení Anthropicu k modelům řady 5.6 a dokumentace Claude Code (ověřeno 2026-12-23). Novější modely si práci kontrolují samy, takže opakované plné sady a dvojí kontrola stojí čas bez přínosu; předání malého úkolu subagentovi stojí víc než jeho provedení. Sonnet 5.6 má výchozí effort `medium` (Sonnet 5.5 měl `high`), proto se uvádí výslovně. Filtr „hlas jen závažné“ bere model doslova a nálezy ztrácí. `model` a `effort` v hlavičce příkazu platí jen pro tah, ve kterém byl spuštěn, takže vícekolový `/discover-project` potřebuje silný model nastavený v celé relaci. `allowed-tools` jen předem povoluje, ostatní nástroje zůstávají dostupné; tvrzení v poznámkách k T-11 bylo mylné.

Důsledek: Třídy rizika, druhy souhlasu, větve a zákazy v `.claude/settings.json` se nemění. Hodnoty effortu jsou výchozí odhad podle dokumentace, na tomto projektu nezměřený. Zákaz úprav kódu v analytických příkazech drží text, ne nástroj. Vyžaduje Claude Code 2.1.354 nebo novější. Přenos do odvozených repozitářů až po vyzkoušení (T-13).

Schválení:
- Rozsah: T-14 až T-16 podle návrhu v chatu, včetně menšího delegování a volání reviewera jen u třídy C a změn API; bez merge do hlavní větve a bez přenosu do odvozených repozitářů
- Revize: návrh předložený v chatu 2026-12-23; implementace ve větvích `task/T-14-prikazy-a-agenti` až `task/T-16-evidence-a-metodika`
- Schválil: Michal (uživatel v chatu)
- Datum: 2026-12-23
