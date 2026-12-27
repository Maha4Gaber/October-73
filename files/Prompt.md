GAME STUDIO — READ-ONLY INVENTORY USING PYTHON

The previous PowerShell inventory attempts failed.

Use Python 3 directly through the VS Code integrated terminal.

Do not use PowerShell subprocesses or shell-based directory-size commands.

Scope — ONLY these three directories

1. "D:\react three\october-73"
2. "D:\react three\SalahEldin_CharacterFactory"
3. "D:\GAME_STUDIO_WORKSPACE"

Do not inspect any other directory.

Required measurements

For each directory, recursively calculate:

- Total file count.
- Total folder count.
- Total bytes and GB.
- Largest 20 files.
- Extension counts and total bytes.
- ".git" total size.
- ".git/lfs/objects" total size, if present.
- Number and size of ignored/untracked files where safely measurable.

Do not follow symbolic links, junctions, or reparse points.

Report unreadable files and directories separately.

Also measure:

- Total free space on drive D:.
- Total used space on drive D:.

Execution requirements

1. First verify that Python can execute:
   "python --version"

2. Run the inventory directly in Python.

3. Print results to the terminal.

4. Do not create reports or temporary files on disk.

5. Do not silently skip access errors.

6. Do not invent or estimate missing values.

Preservation restrictions

READ-ONLY ONLY.

Do not:

- Copy or move anything.
- Create folders or files.
- Delete or edit anything.
- Run Git fetch, pull, push, checkout, reset, clean, or commit.
- Run production scripts.
- Modify Git or LFS configuration.

Final output

Return exact measurements and any errors.

If Python execution also fails, stop and explain the exact failure.

Wait for user approval before any backup operation.
