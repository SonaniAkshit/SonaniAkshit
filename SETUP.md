# Akshit Sonani • GitHub profile

## Preview locally

Install Node.js 22 or newer. Open a terminal in the extracted folder containing package.json.

```sh
npm ci
npm run preview
```

Open http://127.0.0.1:4173/ and use Switch theme to compare both versions. Stop with Ctrl+C. Restart after editing. The separate Akshit-Preview.html file also works offline with no installation.

## Personalize

Edit profile/config.json. The pixel name accepts 1 to 8 letters A to Z. About entries pair dates with milestones. Their hashes are generated from the text for the git log design. They are not actual commit IDs. Stack items pair labels with Simple Icons slugs. Keep four projects and four links. A project uses the repo slug under your username unless you specify a full link in its link field.

Review the contact links and location before publishing. The cropped photo in profile/avatar.jpg will be public. To replace it, use a square portrait on a white background and clear both photo.mask and photo.frames to empty strings. The crop uses fractional left, top, width and height. Keep [0,0,1,1] for the whole photo.

## Publish when ready

1. Back up your existing README. Clone your public profile repository if needed with `git clone https://github.com/SonaniAkshit/SonaniAkshit.git`. Use the main branch. Check that you are working in the profile repository.
2. Copy the contents of the extracted ZIP into the repository root, including .github and .gitignore. Merge any existing ignore rules. Leave the .git folder intact.
3. In the repository run the commands below, checking the staged changes before committing.

```sh
npm ci
npm run render
npm test
git add README.md SETUP.md .github/workflows/profile-cards.yml .gitignore package.json package-lock.json profile
git diff --cached --stat
git commit -m "Build square profile cards"
git push origin main
```

4. Check Actions → Profile cards. If needed, choose Run workflow on main. The workflow needs write access to repository contents and permission to push to main. It uses GitHub's built-in token. Never store a token in the config.
5. Before later edits run `git pull --ff-only`. Push config changes to refresh the cards. The daily run is scheduled for 03:17 UTC (08:47 India time).

## Data

Without a matching local cache, stats, languages and streak cards show labeled sample data. To fetch locally with a GitHub token already set in your environment run `npm run fetch`, then `npm run render` and `npm test`. With no token, fetch preserves the cache. The cache is ignored by Git.

Commit, PR and issue counts use GitHub's annual contribution collection. Streaks use the last 365 calendar days available. An unfinished UTC day without contributions allows yesterday's streak to continue. Repo and star counts cover owned public non-fork repositories. Language percentages use their combined bytes, rounded to 100 squares. The workflow commits changed cards and README only.
