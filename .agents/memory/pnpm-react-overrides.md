---
name: pnpm React overrides
description: How to set pnpm overrides for React in this workspace's root package.json.
---

## Rule
In root package.json pnpm.overrides, use the explicit version string "19.1.0" for react and react-dom:

```json
"pnpm": {
  "overrides": {
    "react": "19.1.0",
    "react-dom": "19.1.0"
  }
}
```

**Why:** The $react / $react-dom shorthand requires react to be a direct dependency at the workspace root. This monorepo's root only has prettier and typescript as devDependencies, so $react resolves to nothing and pnpm errors with "Cannot resolve version $react in overrides".

**How to apply:** Whenever installing a package with a react peer dep (e.g. Uppy v5), add/verify these overrides before running pnpm install.
