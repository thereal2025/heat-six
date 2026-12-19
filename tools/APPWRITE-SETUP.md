# Turning on usernames, the ideas board, leaderboards and the dashboard

Heat Six keeps these in Appwrite, the same service that already keeps the online saves. They need five tables. Until they exist the game still works: names, ideas, scores and play-time records wait on each player's computer and go out once the tables are there, and the screens say "The online board opens soon".

You only do this once. It takes about five minutes.

**Done on 2026-12-19.** The `hs` database and all six tables exist in the Heat Six project, with three owner accounts. Nothing below needs doing again.

**To add or remove an owner later:**
- In the console: open **Databases → hs**, then each of the six tables, then **Settings → Permissions**. Add or remove that account's user id on the lines that aren't "Any".
- Or run the script below again with every owner's id in `HS_OWNER_ID`, separated by commas.

The console's own **Terminal** (bottom of the console, signed in already) runs the same `appwrite tablesdb ...` commands without an API key. That's how the tables were first made.

## 1. Find your user id

1. Open the Appwrite console (cloud.appwrite.io) and the Heat Six project.
2. Go to **Auth → Users** and click your own account (the email you sign in to the game with).
3. Copy the long id at the top. This is your owner id. Only this account can see the dashboard's numbers, see who wrote each idea, tick ideas off and delete things. For more than one owner, copy each id and put them all in `HS_OWNER_ID` with commas between them.

## 2. Make an API key

1. In the project, go to **Overview → Integrations → API keys → Create API key**.
2. Name it something like "setup". Give it the **databases**, **tables**, **columns** and **indexes** scopes (read and write).
3. Copy the key. Keep it private: don't paste it into the game or into GitHub. You can delete the key after the setup.

## 3. Run the setup

You need Node.js 18 or newer. Open a terminal in the game's folder and run:

**Windows (PowerShell)**

```
$env:APPWRITE_KEY="paste the key here"; $env:HS_OWNER_ID="paste your user id here"; node tools/appwrite-setup.mjs
```

**Mac, Linux or a Chromebook terminal**

```
APPWRITE_KEY="paste the key here" HS_OWNER_ID="paste your user id here" node tools/appwrite-setup.mjs
```

It prints what it made. Running it again is safe: it keeps what's there and only fixes permissions and adds anything missing.

## 4. Use it

- **Usernames:** every player picks one before they play. Two players can't have the same one.
- **Ideas & bugs:** on the title screen and the pause menu. Anyone can add; only you can tick off or delete.
- **Leaderboards:** on the title screen, the pause menu and the Online screen (rank and money).
- **Dashboard:** type the online dev code on the Online screen, the same as for the dev menu. A **Dashboard** button then shows on the title and pause screens for that visit. Sign in to the game with your own account (the one whose id you used) to see the numbers.

## What gets recorded

Each player's username, a random player id, how long they played (active time, and AFK time apart from it: no key, mouse, controller or touch for 2 minutes), when, their online rank and money, story money and progress, whether they're on a phone or computer, the system and browser, and keyboard or controller. If they sign in, only the fact that they signed in. No emails, no IP addresses, nothing else personal.

## The tables (for reference)

| Table | Anyone can | Only you can |
| --- | --- | --- |
| names | add, read | change, delete |
| events (play time) | add | read, delete |
| ideas | add, read | tick off, delete |
| ideaby (who wrote each idea) | add | read, delete |
| scores | add, read | delete |
| gifts (what you give players from the dashboard) | read | add, delete |

## Testing on your own computer

- `http://localhost:.../?cmmock` uses a pretend backend kept in the browser, with the same rules. `?cmmock=owner` acts as your account, `?cmmock=nodb` as if the tables weren't set up yet, `?cmmock=down` as if the internet were off. In the console, `CMMOCK.seed(40)` adds made-up players and `CMMOCK.reset()` empties it.
- Play-time records are only sent from the real website. Add `?cmlive` to send them from localhost as well.
