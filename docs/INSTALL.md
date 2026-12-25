# Install BugsTow on your computer

BugsTow runs on your own computer. You install it with one command and open it in your browser at
**http://localhost:5757**. There is no hosted service: your issues stay on your computer. Only installing,
updating and GitHub import or export use the internet.

## Install

**Windows** (PowerShell):

```powershell
irm https://raw.githubusercontent.com/Gr33nOps/bugstow/main/install.ps1 | iex
```

**macOS / Linux** (Terminal):

```sh
curl -fsSL https://raw.githubusercontent.com/Gr33nOps/bugstow/main/install.sh | sh
```

The installer doesn't need administrator rights, and you don't need to install anything first.
It:

1. downloads the latest BugsTow release from GitHub and checks its SHA-256 checksum
2. downloads a private copy of Node.js from nodejs.org, checked against the official
   checksums. Only BugsTow uses it; it doesn't change any other Node.js on your PC.
3. installs BugsTow, adds a **BugsTow** shortcut (Start menu and desktop on Windows, the
   applications menu on Linux, `~/Applications` on macOS) and a `bugstow` command
4. starts BugsTow and opens it in your browser.

The first time, BugsTow asks: **just you, or with other people?**

- **Local**: just you. Issues are saved in this browser. No account, nothing to set up.
- **Team**: you and people you invite. Issues are saved in BugsTow's data folder on this PC
  and backed up daily. You pick a username and password, then invite people on your Wi-Fi or through Tailscale (below).

Switch any time with the **Local | Team** switch at the bottom of the sidebar (in Team on a phone,
use the account menu). Switching doesn't move anything; in Team, **Copy Local issues** brings all
your Local issues over. To copy one project, open **Projects** in Local, choose its **⋯** menu, then
choose **Copy to Team**. The Local copy stays in place.

## Everyday use

Click the **BugsTow** shortcut, or run `bugstow`. It starts BugsTow in the background (if it
isn't running yet) and opens it in your browser. You can also bookmark http://localhost:5757.

| Command | What it does |
|---|---|
| `bugstow` | Start (if needed) and open BugsTow |
| `bugstow stop` | Stop BugsTow |
| `bugstow restart` | Stop it and start it again |
| `bugstow status` | Is it running? Where is my data? |
| `bugstow data` | Open the data folder |
| `bugstow start --port 5858` | Use another port (remembered) |
| `bugstow start --lan` | Let phones and other computers on your network connect (see below) |
| `bugstow start --local` | This PC only again (the default) |
| `bugstow share` | Let people on other networks connect through Tailscale (see below) |
| `bugstow connect URL` | Make the BugsTow shortcut open a shared Team workspace every time |
| `bugstow disconnect` | Return the shortcut to BugsTow on this computer |
| `bugstow unshare` | Stop sharing through Tailscale |
| `bugstow reset-password <username>` | Forgot a password: sets a temporary one (an email works for older accounts) |
| `bugstow logs` | Show the log |
| `bugstow uninstall` | Remove BugsTow; your data folder is kept |

BugsTow doesn't start by itself when you turn the computer on. Open it when you need it.

**Bring in your GitHub issues:** click **Import from GitHub** and paste the repository link.
Private repositories need a read-only token; the dialog shows how to make one. BugsTow only contacts
GitHub when you import or export. (To turn that off, put `BUGSTOW_OFFLINE=true` in `bugstow.env` and
run `bugstow restart`.)

## Where your data is

Local issues are in the browser you use for BugsTow. Download a backup from **Settings → Data &
backups** now and then. Team data is in this folder:

| System | Data folder |
|---|---|
| Windows | `%LOCALAPPDATA%\BugsTow\data` |
| macOS | `~/Library/Application Support/BugsTow/data` |
| Linux | `~/.local/share/bugstow/data` |

It holds the database (`bugstow.sqlite`), the screenshots and daily backups (`backups/`,
the last 7 are kept). Installing, updating or uninstalling never changes this folder.

### A second copy on another drive

Backups in the data folder don't help if the disk dies. BugsTow can also copy every backup to a
second drive (a USB disk, another internal drive, a NAS). Create an empty file named
`.bugstow-backup-target` in that folder, then create a text file named `bugstow.env` in the
BugsTow folder (the one that contains `data`) and run `bugstow restart`:

```env
BUGSTOW_BACKUP_EXTERNAL_DIR=D:/BugsTow backups
```

`bugstow logs` shows whether backups succeed. Copying the data folder while BugsTow is stopped
also works.

Don't point this at a folder that Google Drive, Dropbox or OneDrive syncs: the copies there are
not encrypted. (BugsTow 2.5 and earlier had cloud backups; they were removed in 2.6, and
`BUGSTOW_BACKUP_CLOUD_DIR` and the WebDAV settings are now ignored.)

## Update

Run the install command again. It stops BugsTow, replaces the app and keeps your data.

## Phones and other computers (`--lan`)

By default only this PC can open BugsTow. `bugstow start --lan` lets devices on the same
network connect over HTTPS, at the address the command prints (for example
`https://192.168.1.20:5757`).

- The certificate is made on your PC, so each browser warns the first time. Check that the
  fingerprint matches the one in the log (`bugstow logs`) before accepting it.
- Windows asks whether Node.js may use the network. Allow it for **private** networks only.
- Everyone signs in with an account on your BugsTow, and all data stays on your PC. Your PC
  must be on for others to use it.
- Only use `--lan` on a network you trust, such as your home Wi-Fi, never on public Wi-Fi.

`bugstow start --local` switches back.

## People on other networks (`bugstow share`)

A `localhost` address only ever opens on your own PC, and `--lan` only reaches your own
network. For a friend somewhere else, BugsTow uses [Tailscale](https://tailscale.com), a free
private-network app. Your PC and your friend's devices join it; nobody else can reach BugsTow,
and it is not published on the open internet.

1. Install Tailscale on your PC and sign in.
2. Run `bugstow share`. It prints an address like `https://my-pc.tail1234.ts.net:5757` with a
   real certificate (no browser warning). BugsTow keeps listening on this PC only; Tailscale
   forwards to it. It uses BugsTow's own port and refuses if something else already uses that
   port in Tailscale, so it never replaces other things you share.
3. Share your PC with your friend: [Tailscale admin console](https://login.tailscale.com/admin/machines)
   → **Machines** → your PC → **⋯** → **Share**, and send them the share link Tailscale gives you.
4. Your friend installs Tailscale, signs in and accepts the share.
5. Invite them (below). Invite links now use the Tailscale address.

Your PC must be on and BugsTow running while they use it. `bugstow unshare` stops sharing;
`bugstow start --lan` also turns it off. The first run can ask you to enable HTTPS certificates
in the Tailscale admin console (a one-time click).

## Inviting people

Inviting needs **Team**. Local is only ever you.

No email is needed or sent. You send an invite link yourself, in any chat.

1. Make BugsTow reachable for them first: `bugstow share` for people elsewhere, or
   `bugstow start --lan` for people on your network (then open the address it prints, not
   `localhost`). The panel warns you when a link would only work on your PC.
2. Open **People & invitations** → **Create invite link** (as a member, or as an admin who can
   invite others too) → **Copy**, and send the link.
3. They open it and see **Join <workspace>**. They pick a **username** and **password** and
   they're in. If they have BugsTow installed, their own shortcut can
   [open your workspace every time](#open-your-teams-workspace-every-time).

Each link works **once, for one person, for 7 days**. Make one link per person. Unused links are
listed in the panel, and you can cancel one there. Someone who already has an account chooses
**I already have an account** on the link's page and signs in; the workspace is added to it.

Forgot a password? On this PC, `bugstow reset-password <username>` sets a temporary one.

## Open your team's workspace every time

If you joined someone else's BugsTow and have it installed yourself, you can make your own shortcut open
their workspace. Expand **Connect to your team** at the top of BugsTow, paste the address or invite link,
and choose **Save and open Team**. Or run this once:

```sh
bugstow connect https://their-address:5757
```

Sign in with the account you made from the invite link. Creating a workspace on your own computer doesn't
connect it to theirs. Only the address is remembered, not the invite. Your own Local issues stay where they are.

To go back, run `bugstow disconnect`, or open http://localhost:5757/?local=1 and disconnect under
**Connect to your team**.

## Keeping some projects to yourself

Either keep them in Local, or keep them in Team in a workspace only you are in.

People you invite see every project in that workspace. To make a Team project private, move it
to a workspace only you are in: in the sidebar, click **⋯** next to the project → **Move to
workspace** → **New workspace, only you** (or an existing one). Its issues and screenshots move
with it. Switch between workspaces at the top left; each shows how many people are in it.

(**Switch to Local** in the account menu opens your separate Local list in this browser. It
doesn't move Team projects.)

## Working with issues

**Find and change.** Search the list, or open **More filters and sorting** to narrow it by priority, severity,
type, date and (in Team) assignee. Tick several issues, or choose **Select all … filtered**, to change
their status, priority, project or assignee together.

**Board.** Choose **Board** for Open, In Progress, Blocked and Fixed columns. Drag a card, or use the status
menu on it.

**Trash.** Deleting an issue moves it to Trash. Choose **Undo** right away, or restore it from Trash later with
its screenshots. **Delete permanently** can't be undone. Deleting a Team project keeps its issues, without a
project, and needs an owner or admin.

**Comments and links.** In Team, an issue shows its comments and what changed. **Copy issue link** gives you a
link to that issue. It only opens for people who are signed in and belong to the workspace.

**Prompts.** **Copy with prompt** copies the issue as instructions for a coding assistant. Open **Prompt
template** to pick a different prompt or save your own in this browser. **Fix references** stores links to the
GitHub pull request or commit that fixed the issue.

**CSV and Markdown.** In Local, go to **Settings → Data & backups**; in Team, use **Actions → Download issues**. These files have the issue text and links but no screenshots, and can't be restored. Use a backup for that.

**Browser extension.** [BugsTow Capture](../extension/README.md) for Chrome and Edge starts an issue from the
page you're on. You check the draft in BugsTow before saving it.

## Export issues to GitHub

Choose **Export to GitHub** (in the sidebar in Local, under **Actions** in Team). Pick all issues or one project, enter the
repository, and paste a fine-grained token limited to that repository with **Issues: Read and write**. The
token is used for this export and never saved.

Titles, descriptions, types and statuses are sent. Screenshots are not. Fixed issues are closed on GitHub after
they're created. Issues that already have a GitHub link are skipped, so you can run the export again.

Keep the dialog open until it finishes. If GitHub refuses an issue, the export stops and tells you how far it
got. If your connection drops, look on GitHub before you retry: the last issue may have been created even though
BugsTow didn't hear back. With `BUGSTOW_OFFLINE=true`, export is off.

## For a whole team

To run BugsTow on a server for many people, use the Docker setup in
[SELF_HOSTING.md](SELF_HOSTING.md). It's the same app with team settings and backups to a
second disk.

## Uninstall

```sh
bugstow uninstall
```

This removes the app, the private Node.js, the shortcuts and the `bugstow` command. Your data
folder stays; delete it yourself if you want your issues gone.

## Troubleshooting

- **"Port 5757 is used by another program"**: run `bugstow start --port 5858`.
- **It doesn't start**: `bugstow logs` shows why.
- **The `bugstow` command isn't found**: open a new terminal. On Linux/macOS, make sure
  `~/.local/bin` is on your PATH.
- **Forgot a password**: `bugstow reset-password <username>` prints a temporary password; you choose a
  new one when you sign in. Older accounts can use their email.
