# dkit community setups

Developer setups shared by the community. Install one with [dkit](https://github.com/ikramawol/Devkit):

```bash
dkit setup list                 # browse, most liked first
dkit setup info fuad/fullstack  # what's in it, and what you already have
dkit setup install fuad/fullstack
```

## Share yours

```bash
dkit setup share
```

dkit asks which tools and stacks to include, shows you the exact file, and gives you a link that opens a pull request here. No Git needed.

## What a setup can contain

Only tools from dkit's catalog and stack recipes, nothing else: no editor extensions, settings, scripts, names, emails or file paths. So installing someone's setup can only install catalog tools, the same way `dkit install` does, and you pick which ones.

Each setup lives at `setups/<your-github-username>/<id>.json`. You can only add or change files in your own folder: CI checks that the folder matches the GitHub account that opened the pull request.

## Ratings and reviews

Every setup gets a discussion in the **Setups** category. 👍 it to like it, and comment to review it or ask questions. The number of 👍 is shown in `dkit setup list` and on the website.

## Featured setups

Maintainers list setups to feature in `featured.json`, e.g. `["fuad/fullstack"]`. They're shown first on the website.
