# How to publish the JomSplit prototype on GitHub Pages

No coding and no command line: you do everything on github.com in your browser.
At the end you get a public link like `https://YOUR-USERNAME.github.io/jomsplit/`
that anyone (lecturer, group members) can open.

---

## Words you will see

| Word | What it means |
|---|---|
| **Repository (repo)** | A project folder stored on GitHub. |
| **Commit** | A saved version of your files, with a short note about what changed. |
| **Branch `main`** | The main copy of your files. GitHub Pages publishes from it. |
| **GitHub Pages** | Free hosting by GitHub that turns your repo into a website. |

---

## Step 0 – Have the files in a folder on your computer

You need the prototype files in a normal folder you can open, for example `Documents\jomsplit`.
It should contain:

```
index.html
app.html
demo.html
HOW-TO-PUBLISH.md
assets/      (css and js folders inside)
merchant/    (18 .html files)
employer/    (verify.html)
```

**Do not upload:**
- a folder called `.claude`, if you see one. It is only for the preview on this computer.
- `NUMBERS-TO-CHECK.md`. It is the group's internal checklist and would become public.

---

## Step 1 – Create the repository

1. Go to <https://github.com> and sign in.
2. Top-right, click **+** → **New repository**.
3. **Repository name:** `jomsplit`
4. Choose **Public**. GitHub Pages is free only for public repositories on a free account.
5. Tick **Add a README file**.
6. Click **Create repository**.

## Step 2 – Upload the files (your first commit)

1. In your new repo, click **Add file** → **Upload files**.
2. Open your `jomsplit` folder in File Explorer.
3. Select everything **except** `.claude` and `NUMBERS-TO-CHECK.md`:
   `index.html`, `app.html`, `demo.html`, `HOW-TO-PUBLISH.md`, and the folders `assets`, `merchant`, `employer`.
4. Drag them all into the GitHub upload box. Use Chrome or Edge, because they keep the folders.
5. Wait until every file is listed. There are 35 files.
6. Scroll down to **Commit changes**:
   - In the first box, write a short note, e.g. `Add JomSplit prototype`.
   - Keep **Commit directly to the `main` branch** selected.
7. Click **Commit changes**.

✅ Check: the repo's front page shows `index.html`, `app.html`, `demo.html` and the folders `assets`, `merchant`, `employer`.
If you see `index.html` inside another folder instead, the files went one level too deep. See *Problems* below.

## Step 3 – Turn on GitHub Pages

1. In the repo, click **Settings** (top menu, gear icon).
2. In the left menu, click **Pages**.
3. Under **Build and deployment**, set:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main`
   - **Folder:** `/ (root)`
4. Click **Save**.
5. Wait 1–2 minutes, then refresh the page. A box appears: **"Your site is live at https://YOUR-USERNAME.github.io/jomsplit/"**.
6. Click **Visit site**.

## Step 4 – Check the live site

Open the link and test:

- [ ] The landing page shows the phone on the right (on a laptop).
- [ ] **Open diner app** → *I already have an account* → *Log in as demo diner* → Scan → the Table 8 bill opens.
- [ ] **Restaurant dashboard** → *Log in as demo restaurant* → the dashboard shows the reserve alert.
- [ ] **Demo guide** opens and every link in "Every screen" works.

Share the link with your group: `https://YOUR-USERNAME.github.io/jomsplit/`

---

## Updating later (a new commit)

1. Open the repo → **Add file** → **Upload files**.
2. Drag in only the files you changed. Keep the same folder structure, e.g. drag the whole `assets` folder if you changed a file inside it.
3. GitHub replaces files with the same name.
4. Write a note, e.g. `Update forecast figures`, and click **Commit changes**.
5. The website updates by itself after 1–2 minutes. Press **Ctrl + F5** to refresh without the old cached copy.

To see older versions, click the **clock icon / "commits"** link on the repo's front page.

---

## Problems?

| Problem | Fix |
|---|---|
| The site shows **404** | Wait 2 more minutes. Check that `index.html` is in the top level of the repo, not inside a folder. |
| Files ended up in `jomsplit/jomsplit/...` | You dragged the outer folder. Delete the repo (Settings → bottom → *Delete this repository*), create it again, and drag the **contents** of the folder instead. |
| A page looks unstyled | The `assets` folder is missing or misnamed. Upload it again with the `css` and `js` folders inside. |
| The demo remembers old clicks | Use **Reset demo data** in the Demo guide, or the *Me* tab in the diner app. Demo data is saved only in your own browser. |
| GitHub says "too many files" | Upload in two goes: first the loose files and `assets`, then `merchant` and `employer`. |

---

*The prototype is static: there is no server, no database, and no real payments or personal data.*
*Everything it "saves" stays in the visitor's own browser.*
