# Media Pool & Folder Grouping

**Status:** Done (UI & in-session organization)  
**Scope:** Video Studio (`src/tools/video/Library.tsx`, `src/tools/media/mediaStudio.css`)

## Overview

The **Media** tab in the Video Studio Library panel acts as a DaVinci-style **Media Bin** while preserving the CapCut-style top tab bar (`Media`, `Audio`, `Text`, `Stickers`, `Effects`, `Transitions`, `Filters`).

## Completed Features

- **Media Bin as default tab**: `Media` is always the first tab and opens by default.
- **Toolbar**:
  - View mode switcher (**Grid**, **Large icons**, **List**) — selected view preserves its `--hue` highlight on hover.
  - Live **Search** input with clear button.
  - **Filter & Sort** dropdown (striped filter icon) combining:
    - Filter: `All`, `Video`, `Audio`, `Image`, `Timeline`
    - Sort: `Name (A–Z)`, `Type`, `Duration`
  - Single **`+` Add dropdown** (centered square button after the filter icon) replacing separate creation tiles:
    - Import media / Import audio
    - New folder
    - New drawing / fire / water / timeline
- **Breadcrumb navigation**: Starts at **`Master`**, supports nested folders, and drops assets onto any breadcrumb segment to move them there.
- **Folder grouping**:
  - Folders are rendered in a dedicated **`Folders`** group above the **`Media`** items group when folders exist in the current view.
  - Supports inline folder renaming (`NameBox`), drag-and-drop into folders, and right-click **Move to folder** on media items.
- **Delete confirmation**: Removing any media asset, timeline, audio item, or folder opens a confirmation dialog warning when an item is used in the project.

## Future Follow-Up

- Persist `bins` and asset-to-bin assignments inside `.jpxo` project files (`model.ts` / `keep.ts`) so folder structure survives reload and sharing.
