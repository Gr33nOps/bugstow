<div align="center">
  <img src="public/favicon.svg" width="56" height="56" alt="" />
  <h1>BugsTow</h1>
  <p><strong>Spot it. Stow it. Fix it.</strong></p>
  <p>A small issue tracker that runs on your own computer.<br />Use it alone, or invite a few people over your Wi-Fi or Tailscale.</p>
  <p>
    <a href="https://github.com/Gr33nOps/bugstow/releases/latest"><img src="https://img.shields.io/github/v/release/Gr33nOps/bugstow?style=flat&color=0f766e" alt="Latest release" /></a>
    <a href="https://github.com/Gr33nOps/bugstow/actions/workflows/ci.yml"><img src="https://github.com/Gr33nOps/bugstow/actions/workflows/ci.yml/badge.svg" alt="Build and tests" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-475569" alt="MIT license" /></a>
  </p>
  <p><a href="#install">Install</a> · <a href="#local-or-team">Local or Team</a> · <a href="#invite-people">Invite people</a> · <a href="docs/INSTALL.md">Guide</a></p>
</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/workspace-dark.jpg" />
  <img src="docs/screenshots/workspace.jpg" alt="BugsTow showing open issues grouped into Storefront, Mobile app and Help center projects, with the Local and Team switch at the bottom of the sidebar" />
</picture>

Write down a bug when you see it, with a screenshot, and sort it into a project. Later, work through the list, or copy an issue as a prompt for your coding assistant. You can also import the issues from a GitHub repository.

BugsTow is free and open source. There is no account to create with us, no hosted service and no cloud storage: your issues stay on your computer.

## Install

**Windows** (PowerShell):

```powershell
irm https://raw.githubusercontent.com/Gr33nOps/bugstow/main/install.ps1 | iex
```

**macOS or Linux** (Terminal):

```sh
curl -fsSL https://raw.githubusercontent.com/Gr33nOps/bugstow/main/install.sh | sh
```

The installer brings its own copy of Node.js, checks every download against its checksum, adds a **BugsTow** shortcut and opens **http://localhost:5757**. It doesn't need administrator rights. Run the same command again to update; your issues are kept.

## Local or Team

<img src="docs/screenshots/welcome.jpg" alt="The first screen asks: Just you, or with other people? with the choices Local and Team" width="100%" />

|  | **Local** | **Team** |
| --- | --- | --- |
| For | Just you | You and people you invite |
| Issues are saved | In this browser | In BugsTow's folder on your computer, backed up daily |
| Sign-in | None | A username and password for each person |
| Others join | — | On your Wi-Fi, or from anywhere through Tailscale |

Switch any time with the **Local | Team** switch at the bottom of the sidebar. Switching never moves or deletes anything. When you start using Team, **Copy Local issues** brings all your Local work along. To bring one project, open **Projects**, choose its **⋯** menu, then choose **Copy to Team**.

## Invite people

<img src="docs/screenshots/invite.jpg" alt="People in Storefront team: an invite link with a Copy button, and a note that the link works for people this PC is shared with in Tailscale" width="100%" />

1. **Let them reach your computer.** Same Wi-Fi or office: run `bugstow start --lan`. Somewhere else: install [Tailscale](https://tailscale.com) (free) on your PC and theirs, run `bugstow share`, and share your PC with them in Tailscale.
2. **Send a link.** In Team, open **People & invitations** → **Create invite link** → **Copy**, and send it in any chat.
3. **They join.** They open the link, pick a username and password, and they're in. No email is needed or sent.
4. **Optional: point their shortcut at it.** If they have BugsTow installed, they choose **Copy setup command** at the top of your workspace and run it once. Their BugsTow shortcut then opens it every time.

Each link works once, for one person, for 7 days. People you invite see every project in that workspace; to keep one to yourself, move it to a workspace only you are in (**⋯** next to the project → **Move to workspace**). Your computer needs to be on while they use BugsTow. [Step by step](docs/INSTALL.md#people-on-other-networks-bugstow-share).

## What you can do

<img src="docs/screenshots/capture.jpg" alt="The New issue dialog with title, description, project, type, priority, optional report details and screenshots" width="100%" />

**Write it down.** Press <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> on a Mac), give the issue a title and paste your screenshots. Everything else is optional: project, type or your own badge, priority, steps to reproduce, expected and actual behavior. **Fix spelling & grammar** runs on your computer, and so does **Voice** in browsers that support it. BugsTow points out similar issues you already have.

<img src="docs/screenshots/board.jpg" alt="The board with Open, In Progress, Blocked and Fixed columns" width="100%" />

**Keep track.** Use the list or the board. Issues are Open, In Progress, Blocked or Fixed, and you can search, filter, sort or change several at once. Deleted issues go to Trash until you restore them or delete them for good.

<img src="docs/screenshots/issue.jpg" alt="An open issue with its status, description, screenshot, and the Copy with prompt and Mark completed buttons" width="100%" />

**Fix it.** **Copy with prompt** copies the issue as instructions for a coding assistant, with the screenshot where the app you paste into accepts one. There are six prompt templates, or write your own. You can link the pull request or commit that fixed the issue.

**Work with others.** In Team you can assign issues, comment, see what changed and copy a link to an issue. A project can be moved to another workspace.

**Use it with GitHub.** Import a repository's issues by pasting its link. Importing again adds the new ones and updates which are open or closed, and nothing changes on GitHub. You can also export issues to a repository with a token that has *Issues: Read and write*; screenshots are not sent.

**Take your data out.** Team is backed up daily, with an optional copy on a second drive. Local can download a backup, encrypted if you like. Both export CSV and Markdown.

There is also an optional [Chrome and Edge extension](extension/README.md) that starts an issue from the page you're on.

## Your data

- Local issues live in your browser; Team data lives in a folder on the computer running BugsTow. Nothing is uploaded to the maintainer. GitHub export sends the selected issue text to the repository you choose.
- After installation everything works offline. GitHub import, export and updates use the internet. [Details](docs/OFFLINE.md)
- BugsTow doesn't encrypt data at rest. Clearing browser data deletes Local issues, so keep a backup, and whoever runs a Team computer can read its data.

## Everyday commands

| Command | What it does |
| --- | --- |
| `bugstow` | Start BugsTow (if needed) and open it |
| `bugstow stop` · `bugstow restart` | Stop it · stop and start it again |
| `bugstow status` · `bugstow logs` | See whether it's running and where the data is · show the log |
| `bugstow start --lan` | Let devices on your Wi-Fi connect |
| `bugstow share` · `bugstow unshare` | Let people elsewhere connect through Tailscale · stop |
| `bugstow connect <address>` · `bugstow disconnect` | Make the shortcut open someone else's workspace · go back to this computer |
| `bugstow reset-password <username>` | Set a temporary password for someone who forgot theirs |
| `bugstow uninstall` | Remove the app; your data folder is kept |

## Documentation

| | |
| --- | --- |
| [Install guide](docs/INSTALL.md) | Installing, updating, Wi-Fi and Tailscale, invites, backups, troubleshooting |
| [Team server with Docker](docs/SELF_HOSTING.md) | Running BugsTow on a dedicated server for a larger team |
| [Offline use](docs/OFFLINE.md) | What connects where, and how to check it yourself |
| [Changelog](CHANGELOG.md) | What changed in each version |
| [Security policy](SECURITY.md) | Reporting a vulnerability privately |
| [Contributing](CONTRIBUTING.md) | Development setup, tests and pull requests |

Found a bug or have an idea? [Open an issue](https://github.com/Gr33nOps/bugstow/issues/new/choose).

## Development

React, TypeScript, Vite and Tailwind CSS in the browser; Express, SQLite and better-auth on the server.

```sh
npm ci
npm run dev          # http://localhost:8443
npm test && npm run typecheck
```

The server, tests and pull-request workflow are described in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) · made by [Gr33nOps](https://github.com/Gr33nOps)
