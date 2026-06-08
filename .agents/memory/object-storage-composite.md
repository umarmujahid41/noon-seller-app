---
name: object-storage-web tsconfig composite requirement
description: lib/object-storage-web must have composite:true or leaf artifacts get TS6306.
---

## Rule
lib/object-storage-web/tsconfig.json must include:
- "composite": true
- "declarationMap": true  
- "emitDeclarationOnly": true

**Why:** The skill template ships without composite mode, but any artifact that references it via tsconfig "references" array requires the referenced project to have composite:true (TypeScript TS6306 error otherwise).

**How to apply:** After copying the object-storage-web template, always update its tsconfig.json to add these three fields before running typecheck:libs.
