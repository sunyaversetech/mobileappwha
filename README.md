# What's Happening Australia — mobile app

Expo (React Native) app for discovering events, booking tickets and booking local services, plus the WHA for Business tools.

## Requirements

- Node.js 20+
- Expo SDK 58 (installed via `npm install`)
- A development build or Expo Go on a device/simulator

## Getting started

```bash
npm install
npx expo start
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run lint` | Lint with `eslint-config-expo` |
| `npm run typecheck` | Type-check with `tsc --noEmit` |

Add packages with `npx expo install <package>` so versions match the SDK.

## Project structure

```
src/
  app/            Expo Router routes (every file is a screen; _layout.tsx defines navigators)
  components/
    ui/           Base UI kit (AppText, Icon, Button, Sheet, Tabs, TextField, …)
    common/       Shared feature pieces used on several screens
    navigation/   Floating tab bar
  data/           Catalog (events, services) and feed builders
  store/          App-wide state (saved items, account, booking and ticket drafts)
  theme/          Design tokens: colors, typography, layout, icons
  assets/         Images and vector illustrations
```

### Styling rules

- Never hard-code colours, fonts or font sizes in screens: use `@/theme` tokens (`colors`, `fontSize`, `textVariants`, `spacing`, `radius`, `size`, `shadows`).
- A component used on two or more screens lives in `src/components`; a piece used on one screen stays inside that screen file.

## Git workflow

- `main` is the stable branch; work happens on short-lived branches such as `feat/<name>`, `fix/<name>` or `chore/<name>`, merged through pull requests.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:` …).
- Versions follow [Semantic Versioning](https://semver.org/); record changes in `CHANGELOG.md` and tag releases as `vX.Y.Z`.
- Run `npm run lint` and `npm run typecheck` before committing.
