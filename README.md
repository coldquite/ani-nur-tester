# ani-nur-tester
Příprava na teoretickou část zkoušky ANI-NUR · FIT ČVUT · https://coldquite.github.io/ani-nur-tester/

## Procvičování
- **Anki – opakování:** splatné otázky před novými, bez denního limitu. Těžké, Dobré a Snadné volí interval; Znovu vrací kartu za 10 min. Jde o jednoduché intervaly 1/3/7/14/30/60 dní, nikoli FSRS.
- **Náhodná série:** každá vybraná otázka jednou v promíchaném pořadí, bez omezení splatností. Hodnocení se ukládá do stejných intervalů jako v Anki; přeskočení není hodnocení. Výběr, režim a série se zachovají při obnovení stejné karty prohlížeče.
- Výběr sady a tématu je v jediném seznamu. 60 cvičných formulací oficiálních okruhů, 21 autorských adaptací historických témat FIT Wiki. Zdroje u odpovědí.

Simulace ústní zkoušky je neoficiální: 15 + 15 + 20 bodů, třetí praktická analýza, vlastní hodnocení, minimum 25/50. Skóre simulace nemění intervaly. Pokrok a rozepsaná simulace zůstávají v prohlížeči (`ani-nur:progress:v1`); export/import JSON pro přenos mezi zařízeními. V moderním prohlížeči zápisy používají Web Locks, ve starším upravuj pokrok jen v jedné kartě.

## Kontrola
`node test-nur.cjs app.js data.js`; GitHub Actions spouští testy před nasazením na GitHub Pages.
