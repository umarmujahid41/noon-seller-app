---
name: Object storage setup
description: How object storage is wired in this project — bucket, server files, client lib, tsconfig refs, React overrides.
---

## What was done
- Bucket provisioned via `setupObjectStorage()` — secrets set: DEFAULT_OBJECT_STORAGE_BUCKET_ID, PUBLIC_OBJECT_SEARCH_PATHS, PRIVATE_OBJECT_DIR
- Server files copied from skill templates into artifacts/api-server/src/lib/ and src/routes/storage.ts
- Client lib copied to lib/object-storage-web/
- Storage router mounted at /storage in artifacts/api-server/src/routes/index.ts
- OpenAPI spec updated with /storage/uploads/request-url endpoint + UploadUrlRequest/UploadUrlResponse schemas
- lib/object-storage-web added to root tsconfig.json references and artifacts/noon-listing/tsconfig.json references
- @workspace/object-storage-web added as dependency in artifacts/noon-listing/package.json

## Packages installed
- artifacts/api-server: @google-cloud/storage, google-auth-library
- artifacts/noon-listing: @uppy/aws-s3, @uppy/core, @uppy/dashboard, @uppy/react

**Why:** React overrides needed because Uppy v5 declares react>=19 peer dep but workspace uses React 19.1.0 — without overrides pnpm might resolve duplicates.
