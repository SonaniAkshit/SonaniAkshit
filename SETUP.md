# Emerald profile cards for SonaniAkshit

This update goes into the root of your existing SonaniAkshit/SonaniAkshit profile repository. Keep the existing package files, photo, README, preview script and cards.

1. In GitHub Desktop select main, Fetch origin and Pull if offered. Save any local edits first.
2. Unzip the update outside the repository. Copy the contents including .github and profile into the repository root. Merge folders and replace the matching files. This replaces the config with the emerald Bengaluru version. Review your personal details and links before committing.
3. Commit to main and Push origin. No terminal or personal token is required.
4. On GitHub open Actions > Profile cards. Check the first run or choose Run workflow on main. The workflow needs permission to write repository contents and push to main. A successful run publishes changed cards only. Pull the new commit in Desktop before editing again.

## How the data works

The workflow runs on pushes to main in the profile repository, manually and hourly at minute 17 UTC. Scheduled runs can be delayed. Pushes in other repositories are picked up on refresh. No automatic pushes occur from your computer.

Recent commits shows up to five unique commits attributed to your account from default branches of public non-fork repositories you own. It requests five matches per repository, sorts by commit time and displays India dates. It omits other authors, including the GitHub Actions bot. Public commit subject lines can appear on your profile.

Projects are the four most recently pushed non-archived public non-fork repositories you own with a default branch, excluding the profile repo. A missing description falls back to the push date. GitHub provides the language, topics and stars.

The activity counts use the GitHub contribution collection. The graph and streaks use the last 365 calendar days available. Stars, repository counts and language bytes cover owned public non-forks. Your role, location, links, tools and photo remain personal choices in profile/config.json.

## Local development

Use Node 22 or newer and npm ci. For a local refresh set GITHUB_TOKEN in your environment and run npm run fetch, npm run render and npm test. Never commit a token. npm run preview requires a successful local fetch. Missing data stops generation. Failed workflow runs leave the last published README in place.
