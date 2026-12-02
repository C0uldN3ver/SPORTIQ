# services/ingest — NOG NIET GEBOUWD

Gepland (blueprint p.16–17): provideradapters met typed interface, ruwe snapshots met checksum naar object storage, ETL naar interne UUID's, data-quality gate en een idempotente dagelijkse sync.
Eerste bronnen na rechtencheck: Football-Data.co.uk (historisch), StatsBomb Open Data (selectief), Sportmonks (fixtures, line-ups; betaald).
Regel: een job verzint nooit ontbrekende data.
