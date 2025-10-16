import json
from pathlib import Path
from typing import List, Dict
from chunking import Chunk, get_chunking_statistics


def save_chunks_to_jsonl(
    chunks_by_file: Dict[str, List[Chunk]], output_path: str
) -> None:
    with open(output_path, "w", encoding="utf-8") as f:
        for file_path, chunks in chunks_by_file.items():
            for chunk in chunks:
                json_line = json.dumps(chunk.to_dict(), ensure_ascii=False)
                f.write(json_line + "\n")

    print(f"Saved chunks to {output_path}")


def print_detailed_chunk_report(chunks_by_file: Dict[str, List[Chunk]]) -> None:
    stats = get_chunking_statistics(chunks_by_file)

    print("\n" + "=" * 90)
    print("COMPREHENSIVE CHUNKING ANALYSIS")
    print("=" * 90)

    print("\n📊 OVERVIEW")
    print("-" * 90)
    print(f"Total files processed: {stats['total_files']:,}")
    print(f"Total chunks created: {stats['total_chunks']:,}")
    print(f"Average chunks per file: {stats['avg_chunks_per_file']:.2f}")

    # Size Statistics
    print("\n📏 SIZE STATISTICS")
    print("-" * 90)
    size_stats = stats["size_stats"]
    print(
        f"Total size: {size_stats['total_size_kb']:,.2f} KB ({size_stats['total_size_mb']:.2f} MB)"
    )
    print(f"Average chunk size: {size_stats['avg_size_kb']:.2f} KB")
    print(
        f"Size range: {size_stats['min_size_kb']:.2f} KB - {size_stats['max_size_kb']:.2f} KB"
    )
    print(f"Median chunk size: {size_stats['median_size_kb']:.2f} KB")

    print("\n📦 SIZE CATEGORIES")
    print("-" * 90)
    for category, count in stats["size_categories"].items():
        percentage = (
            (count / stats["total_chunks"] * 100) if stats["total_chunks"] > 0 else 0
        )
        bar = "█" * int(percentage / 2)
        print(f"{category.ljust(12)}: {count:>6,} ({percentage:>5.1f}%) {bar}")

    print("\n🗂️  TOP MIME TYPES")
    print("-" * 90)
    for mime_type, count in list(stats["mime_types"].items())[:5]:
        percentage = (
            (count / stats["total_chunks"] * 100) if stats["total_chunks"] > 0 else 0
        )
        print(f"{mime_type.ljust(40)}: {count:>6,} ({percentage:>5.1f}%)")

    print("\n📄 TOP FILE EXTENSIONS")
    print("-" * 90)
    for ext, count in list(stats["file_extensions"].items())[:5]:
        percentage = (
            (count / stats["total_chunks"] * 100) if stats["total_chunks"] > 0 else 0
        )
        print(f"{ext.ljust(20)}: {count:>6,} ({percentage:>5.1f}%)")

    print("\n📝 CONTENT STATISTICS")
    print("-" * 90)
    content_stats = stats["content_stats"]
    print(f"Total characters: {content_stats['total_characters']:,}")
    print(f"Average content length: {content_stats['avg_content_length']:,.0f} chars")
    print(
        f"Content range: {content_stats['min_content_length']:,} - {content_stats['max_content_length']:,} chars"
    )


def get_sample_chunks(chunks_by_file: Dict[str, List[Chunk]], n_files: int = 5) -> None:
    print("\n" + "=" * 90)
    print(f"SAMPLE CHUNKS (First {n_files} files with multiple chunks)")
    print("=" * 90)

    multi_chunk_files = [
        (path, chunks) for path, chunks in chunks_by_file.items() if len(chunks) > 1
    ]

    for i, (file_path, chunks) in enumerate(multi_chunk_files[:n_files]):
        file_name = Path(file_path).name
        print(f"\n📄 File {i + 1}: {file_name}")
        print(f"   Total chunks: {len(chunks)}")
        print("-" * 90)


if __name__ == "__main__":
    from data_explorer import get_files_by_extension
    from chunking import process_files

    print("=" * 90)
    print("CHUNKING UTILITIES - DEMO")
    print("=" * 90)

    data_dir = "data"

    print("\nCollecting markdown files...")
    md_files = get_files_by_extension(data_dir, ".md")[:100]  # First 100 for demo

    print(f"Processing {len(md_files)} files...")
    chunks_by_file = process_files(md_files)

    print_detailed_chunk_report(chunks_by_file)

    get_sample_chunks(chunks_by_file, n_files=5)

    print("\n" + "=" * 90)
    print("SAVING CHUNKS AND STATISTICS")
    print("=" * 90)

    output_dir = Path("output")
    output_dir.mkdir(exist_ok=True)

    save_chunks_to_jsonl(chunks_by_file, str(output_dir / "chunks_sample.jsonl"))

    print("\n✅ Demo completed!")
