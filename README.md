# site-template

A [Copier](https://copier.readthedocs.io) template for small static websites
built with [Astro](https://astro.build). It generates a site that passes its
own checks from the first commit, and brings later improvements into sites
that already exist.

Each site keeps its own design, content and packages. The template holds what
they have in common: check scripts, tool configuration and a bare starting
point.

## Generate a site

You need Git, Node as in `.nvmrc`, [pnpm](https://pnpm.io) and
[pipx](https://pipx.pypa.io).

```sh
pipx run --spec copier==9.19.3 copier copy gh:homegrown-web/site-template my-site
cd my-site
git init -b main
pnpm install
pnpm verify && pnpm build
git add -A && git commit -m "Generate the site"
```

Copier asks four questions: the repository, the name of the site, who owns its
content and design, and the default language. The answers are stored in
`.copier-answers.yml` in the site's repository, which is usually public.
Private data such as an address or a tax ID never belongs there.

## Update a site

In the site's repository, with everything committed:

```sh
pipx run --spec copier==9.19.3 copier update --defaults
pnpm install
pnpm verify && pnpm build
```

Then review the diff and commit it. An update goes to the newest version tag of
the template, or to `main` while there is no tag.

`--defaults` keeps the answers. To change the name or the default language
later, edit `site/src/site.config.json`: these files belong to the site, so a
new answer would not reach them.

## What belongs to whom

| Belongs to | Files | On an update |
|---|---|---|
| Template | everything not listed below, such as `scripts/` and the configuration of ESLint, Prettier, TypeScript and Vitest | changes arrive; a file the site changed too is merged and can end in a conflict |
| Site | `site/`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `REUSE.toml`, `README.md`, `SECURITY.md` | never touched, and never brought back once deleted |

The list is `_exclude` in `copier.yml`. Because packages belong to the site, a
new command or package in the template's `package.json` does not reach
existing sites; add it there by hand.

## Work on the template

- `template/` becomes the site. Files ending in `.jinja` are rendered, all
  others are copied as they are. Placeholders are written `[[ site_name ]]`.
- Keep rendered files few: tools and editors cannot read them.
- Nothing about a particular site goes in here: no design, fonts, logos,
  photographs or texts.
- Sites get a change once it has a version tag (`v1.2.3`). Tags are set on
  `main` by the maintainer and never moved.
- `tests/` generates sites and checks them. Run it with
  `node --test 'tests/*.test.ts'`. It needs pnpm and pipx; the environment
  variables `COPIER` and `REUSE` can name other commands.

To try uncommitted changes, generate a site from the local folder:
`copier copy --vcs-ref HEAD path/to/site-template my-site`.

## Licence

MIT, see `LICENSES/MIT.txt`.
