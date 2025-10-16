from pathlib import Path
from typing import List, Optional, Dict
import argparse

from data_explorer import get_files_by_extension
from chunking import Chunk, process_files
from chunking_utils import (
    save_chunks_to_jsonl,
    print_detailed_chunk_report,
    get_sample_chunks,
)
from vector_db import delete_chroma_collection, feed_chroma_db, query_chroma_db


def collect_all_files(root_dir: str, extensions: List[str]) -> List[str]:
    all_files = []

    print("\n📁 Collecting files by extension:")
    print("-" * 70)

    for ext in extensions:
        try:
            files = get_files_by_extension(root_dir, ext)
            all_files.extend(files)
            if files:
                print(f"  {ext:10s}: {len(files):5,} files")
        except Exception as e:
            print(f"  {ext:10s}: Error - {e}")

    return all_files


def preprocess_folder_into_chunks(
    root_dir: str,
    output_dir: str = "output",
    extensions: Optional[List[str]] = None,
    max_files: Optional[int] = None,
) -> Dict[str, List[Chunk]]:
    if extensions is None:
        extensions = [
            ".md",
            ".markdown",
            ".yaml",
            ".yml",
            ".html",
            ".json",
            ".py",
            ".sh",
            ".go",
            ".mermaid",
        ]

    print("=" * 90)
    print("RAG PREPROCESSING WORKFLOW")
    print("=" * 90)
    print(f"\nRoot directory: {root_dir}")
    print(f"Output directory: {output_dir}")
    print(f"File extensions: {', '.join(extensions)}")

    print("\n" + "=" * 90)
    print("STEP 1: FILE COLLECTION")
    print("=" * 90)

    all_files = collect_all_files(root_dir, extensions)

    if max_files:
        all_files = all_files[:max_files]
        print(f"\n⚠️  Limited to first {max_files} files for processing")

    print(f"\n✅ Total files collected: {len(all_files):,}")

    print("\n" + "=" * 90)
    print("STEP 3: CHUNKING")
    print("\n" + "=" * 90)

    chunks_by_file = process_files(all_files)

    print("\n✅ Chunking completed!")

    print("\n" + "=" * 90)
    print("STEP 4: ANALYSIS REPORT")
    print("=" * 90)

    print_detailed_chunk_report(chunks_by_file)
    get_sample_chunks(chunks_by_file, n_files=5)

    print("\n" + "=" * 90)
    print("STEP 5: SAVING RESULTS")
    print("=" * 90)

    output_path = Path(output_dir)
    output_path.mkdir(exist_ok=True)

    print("\nSaving chunks in multiple formats...")
    save_chunks_to_jsonl(chunks_by_file, str(output_path / "chunks.jsonl"))

    from chunking import get_chunking_statistics
    import json

    stats = get_chunking_statistics(chunks_by_file)
    with open(output_path / "statistics.json", "w") as f:
        json.dump(stats, f, indent=2)
    print(f"Saved statistics to {output_path / 'statistics.json'}")

    print("\n" + "=" * 90)
    print("🎉 WORKFLOW COMPLETED SUCCESSFULLY!")
    print("=" * 90)
    print(f"\nOutput files saved to: {output_path.absolute()}")
    print("  - chunks.jsonl: Line-delimited JSON (for streaming/batch processing)")
    print("  - statistics.json: Summary statistics")

    return chunks_by_file


def main():
    parser = argparse.ArgumentParser(
        description="RAG Preprocessing: Intelligent chunking of documentation files"
    )
    parser.add_argument("root_dir", help="Root directory containing files to process")
    parser.add_argument(
        "--output",
        default="output",
        help="Output directory for processed chunks (default: output)",
    )
    parser.add_argument(
        "--max-files", type=int, help="Maximum number of files to process (for testing)"
    )
    parser.add_argument(
        "--extensions",
        nargs="+",
        help="File extensions to process (default: .md .yaml .html .json .py .sh .go .mermaid)",
    )

    args = parser.parse_args()

    preprocess_folder_into_chunks(
        root_dir=args.root_dir,
        output_dir=args.output,
        extensions=args.extensions,
        max_files=args.max_files,
    )


if __name__ == "__main__":
    delete_chroma_collection("documents")
    chunks = preprocess_folder_into_chunks(root_dir="data", output_dir="output")
    feed_chroma_db(chunks)
    results = query_chroma_db("How to use agents?", n_results=5)
    print("\nQuery Results:")
    for i, doc in enumerate(results, 1):
        print(f"\nResult {i}:\n{doc}\n{'-' * 40}")
