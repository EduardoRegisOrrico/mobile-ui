# AGENTS.md (mobile-ui)

React Native components several Expo apps share. [`README.md`](README.md) has what is here and how an app uses it.

- **No value written in a component.** Colours, fonts, sizes, radii and the icon set come from `useTheme()`. A new value
  is a new field on `Theme` (`theme.tsx`).
- **A difference between apps is a theme value** (`tabBar: 'solid'`, `radius.composer`, `colors.bone`), never a fork of
  the component and never an `if (app === …)`.
- **This repository is public.** Never name an app that uses the package, its screens, its customers or its people: not
  in code, comments, docs, commit messages or branch names.
- **The tab bar is Apple's on an iPhone, ours on Android** (as `Switch` and `Segmented` are). Apps render `AppTabs`
  (`app-tabs.tsx`), never `Tabs` with `TabBar` directly. iPhone tab icons are SF Symbols only (see `AppTab`), and lists
  leave room for either bar with `useTabBarSpace()`, never a fixed number. Our bar copies Apple's size and place: as wide
  as its tabs (`tabBarWidth`) and centred, full width only when they don't fit, and on an iPhone at the height of
  Apple's bar (`useTabBarBottom`).
- Peer dependencies are floors (`>=`), never exact versions: each app keeps the React Native, Reanimated and Expo
  versions it has.
- Every spinner is `Spinner`, never React Native's `ActivityIndicator`. Pull to refresh keeps the system's
  `RefreshControl`.
- **A photo opens from its thumbnail** (`PhotoButton`): the thumbnail is empty while the photo is away and back before
  the modal goes, or Android shows a hole. Places are read with `measure`, not `measureInWindow`, which may leave out
  Android's status bar. The picture is on `theme.photo.stage` with `theme.photo.paper` under it, dark and white in every
  theme: never `colors.ink`, which turns light in a dark one, and a drawing with no background is black lines on black.
- **A swipe is a shortcut** (`SwipeRow`): the app also puts the same actions inside the row and in its
  `accessibilityActions`. The last action is the one a long swipe does. A deletion only where it can be undone: its
  `onPress` answers `false` when it is, and the row comes back.
- **What a finger moves is let go with its speed**: `spring`, `project` and `rubber` (`physics.ts`), also for an app's
  own gestures.
- Code and comments in English. Text a user reads comes from the app where it can.
- Check a change with `npm run typecheck` and by running `example/`, whose themes and content are invented. A new
  component gets a demo in `example/src/demos/index.tsx`, which puts it in the app and on the site, and a pair of
  pictures in `example/public/shots/` for the site and the README.
