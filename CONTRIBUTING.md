# Contributing to Culmen

Issues and pull requests are welcome. Everyone who takes part follows the [code of conduct](CODE_OF_CONDUCT.md).

## License

Culmen is released under the [MIT license](LICENSE). By opening a pull request, you agree that your contribution is licensed under the same terms. There is no contributor license agreement and no sign-off line.

## Issues

- Search open and closed issues before you open a new one.
- Use the bug report or feature request form.
- Report security problems privately, as [SECURITY.md](SECURITY.md) describes.

## Pull requests

1. For anything larger than a small fix, open an issue first so the approach can be agreed before you write code.
2. Read [AGENTS.md](AGENTS.md). Its rules apply to people and coding agents equally.
3. Run `pnpm install`, then make your change on a branch of your fork.
4. Add a changeset with `pnpm changeset` when the change affects a published package.
5. Run `pnpm check`. The pre-push hook runs it too.
6. Open a pull request against `main` and fill in its template.

A pull request may bundle related changes, with one concern per commit. Keep unrelated changes in separate pull requests. A maintainer reviews it and merges it with a merge commit.

## Commits

- Sign every commit with a GPG or SSH key registered on your GitHub account, so that it shows as Verified. `main` accepts only signed commits.
- Follow the commit format in [AGENTS.md](AGENTS.md). The commit-msg hook checks it.
- Maintainers may reword a commit message to fit the format before merging. The change itself stays as you wrote it.
