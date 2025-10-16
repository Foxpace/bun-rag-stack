from pathlib import Path
from typing import List, Set, Optional


def get_markdown_files(
    root_dir: str, extensions: Optional[Set[str]] = None
) -> List[str]:
    if extensions is None:
        extensions = {".md", ".markdown"}

    markdown_files = []
    root_path = Path(root_dir)

    if not root_path.exists():
        raise ValueError(f"Directory does not exist: {root_dir}")

    for file_path in root_path.rglob("*"):
        if file_path.is_file() and file_path.suffix.lower() in extensions:
            markdown_files.append(str(file_path.absolute()))

    return sorted(markdown_files)


def get_files_by_extension(root_dir: str, extension: str) -> List[str]:
    files = []
    root_path = Path(root_dir)

    if not root_path.exists():
        raise ValueError(f"Directory does not exist: {root_dir}")

    for file_path in root_path.rglob(f"*{extension}"):
        if file_path.is_file():
            files.append(str(file_path.absolute()))

    return sorted(files)


def walk_directory(root_dir: str) -> dict:
    root_path = Path(root_dir)

    if not root_path.exists():
        raise ValueError(f"Directory does not exist: {root_dir}")

    stats = {
        "total_files": 0,
        "total_dirs": 0,
        "files_by_extension": {},
        "all_files": [],
    }

    for item in root_path.rglob("*"):
        if item.is_file():
            stats["total_files"] += 1
            stats["all_files"].append(str(item.absolute()))

            ext = item.suffix.lower() or "no_extension"
            stats["files_by_extension"][ext] = (
                stats["files_by_extension"].get(ext, 0) + 1
            )
        elif item.is_dir():
            stats["total_dirs"] += 1

    return stats


if __name__ == "__main__":
    data_dir = "data"

    print("=" * 60)
    print("Testing markdown file collection from data folder")
    print("=" * 60)

    try:
        markdown_files = get_markdown_files(data_dir)
        print(f"\nFound {len(markdown_files)} markdown files")
        print("\nFirst 10 markdown files:")
        for i, file_path in enumerate(markdown_files[:10], 1):
            print(f"{i}. {file_path}")

        if len(markdown_files) > 10:
            print(f"... and {len(markdown_files) - 10} more files")

        print("\n" + "=" * 60)
        print("Directory Statistics")
        print("=" * 60)
        stats = walk_directory(data_dir)
        print(f"\nTotal files: {stats['total_files']}")
        print(f"Total directories: {stats['total_dirs']}")
        print("\nFiles by extension:")
        for ext, count in sorted(
            stats["files_by_extension"].items(), key=lambda x: -x[1]
        ):
            print(f"  {ext}: {count}")

    except ValueError as e:
        print(f"Error: {e}")
