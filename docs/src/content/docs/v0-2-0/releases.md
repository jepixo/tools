---
title: How releases work
slug: v0-2-0/releases
---

A release is a git tag such as `v1.2.0`. The number must match `version` in `package.json`, which the app also shows on screen.

Pushing the tag starts a GitHub Actions workflow that:

1. typechecks the code and checks the translations,
2. builds the app and these docs,
3. saves a copy of the docs for that version,
4. creates a GitHub release with notes and a zip of the built site,
5. updates the `releases` branch, which Cloudflare builds and deploys from.

After the first release, a version menu in the docs lets you read older versions.
