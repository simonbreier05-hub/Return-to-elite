# Befunde roh (Kandidaten, vom Runner)

Sim-Zeit | Schwere-Vorschlag | Beobachtung | Route
---|---|---|---
09:00 | niedrig | Bestätigen verlangt Rückfrage (OPEN_ROOMS) – Runner bestätigt mit acceptOpen/confirmStarted | POST /api/autoplan/confirm
09:00 | mittel | Credit-Spanne Vollzeit 3.75 > 1,5 | GET /api/lists/housekeeper
09:00 | mittel | Level-1-Regel: Jana (L1) hat 12 Credits, nicht weniger als Ø 10.75 | POST /api/autoplan/propose
