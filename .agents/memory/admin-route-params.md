---
name: Express route param typing
description: req.params values in Express are string | string[] — always wrap with String() before parseInt.
---

## Rule
```typescript
const id = parseInt(String(req.params.id));
```
Never `parseInt(req.params.id)` directly.

**Why:** TypeScript infers req.params[key] as string | string[] in Express 5 with strict mode. parseInt expects exactly string, so TS2345 fires. String() coerces both cases safely.
