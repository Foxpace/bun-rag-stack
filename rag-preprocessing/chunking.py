from pathlib import Path
from typing import List, Dict, Any
import re
import uuid
import mimetypes


# ============================================================================
# CHUNKING CONFIGURATION PARAMETERS
# ============================================================================
# Adjust these parameters to fine-tune the chunking behavior for your use case

# Size thresholds for file categorization (in KB)
SIZE_THRESHOLD_TINY = 100000.0  # Files smaller than this are kept whole
SIZE_THRESHOLD_SMALL = 10.0  # Small files may be split by headers
SIZE_THRESHOLD_MEDIUM = 100.0  # Medium files are split by headers
SIZE_THRESHOLD_LARGE = 1024.0  # Large files get aggressive splitting

# Chunking behavior parameters
MAX_CHUNK_SIZE_KB = 10.0  # Maximum size for a single chunk (in KB)
OVERLAP_PERCENT = 0.15  # Overlap between chunks (15% = 0.15)
MIN_HEADERS_FOR_SPLIT = 3  # Minimum header count to trigger header-based splitting
HEADER_PATTERN = r"^(#{2,3})\s+(.+)$"  # Regex pattern for markdown headers (## and ###)

# File extensions that support header-based splitting
MARKDOWN_EXTENSIONS = [".md", ".mdx", ".markdown"]

# ============================================================================


class Chunk:
    def __init__(
        self,
        content: str,
        file_path: str,
    ):
        self.content: str = content
        self.file_path: str = file_path
        path_obj = Path(file_path)

        self.file_name: str = path_obj.name
        self.id: str = f"{path_obj.stem}_{uuid.uuid4().hex[:8]}"

        mime_type, _ = mimetypes.guess_type(file_path)
        self.mime_type: str = mime_type or path_obj.suffix or "application/octet-stream"
        self.size_kb: float = round(len(content.encode("utf-8")) / 1024, 2)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "file_name": self.file_name,
            "file_path": self.file_path,
            "mime_type": self.mime_type,
            "size_kb": self.size_kb,
            "content": self.content,
        }


def get_file_category(size_kb: float) -> str:
    if size_kb < SIZE_THRESHOLD_TINY:
        return "tiny"
    elif size_kb < SIZE_THRESHOLD_SMALL:
        return "small"
    elif size_kb < SIZE_THRESHOLD_MEDIUM:
        return "medium"
    elif size_kb < SIZE_THRESHOLD_LARGE:
        return "large"
    else:
        return "very_large"


def split_by_headers(content: str, file_path: str) -> List[Chunk]:
    chunks = []

    lines = content.split("\n")
    current_chunk = []
    current_header_level = 0
    chunk_id = 0

    for line in lines:
        header_match = re.match(HEADER_PATTERN, line)

        if header_match:
            header_level = len(header_match.group(1))

            if current_chunk and (
                header_level <= current_header_level or current_header_level == 0
            ):
                chunk_content = "\n".join(current_chunk)
                if chunk_content.strip():
                    chunks.append(
                        Chunk(
                            content=chunk_content,
                            file_path=file_path,
                        )
                    )
                    chunk_id += 1
                current_chunk = []

            current_header_level = header_level

        current_chunk.append(line)

    if current_chunk:
        chunk_content = "\n".join(current_chunk)
        if chunk_content.strip():
            chunks.append(
                Chunk(
                    content=chunk_content,
                    file_path=file_path,
                )
            )

    return chunks


def add_overlap(
    chunks: List[Chunk], overlap_percent: float | None = None
) -> List[Chunk]:
    if overlap_percent is None:
        overlap_percent = OVERLAP_PERCENT

    if len(chunks) <= 1:
        return chunks

    overlapped_chunks = []

    for i, chunk in enumerate(chunks):
        content = chunk.content

        if i > 0:
            prev_content = chunks[i - 1].content
            overlap_size = int(len(prev_content) * overlap_percent)
            if overlap_size > 0:
                overlap_text = prev_content[-overlap_size:]
                content = overlap_text + "\n\n" + content

        if i < len(chunks) - 1:
            next_content = chunks[i + 1].content
            overlap_size = int(len(next_content) * overlap_percent)
            if overlap_size > 0:
                overlap_text = next_content[:overlap_size]
                content = content + "\n\n" + overlap_text

        overlapped_chunk = Chunk(
            content=content,
            file_path=chunk.file_path,
        )
        overlapped_chunks.append(overlapped_chunk)

    return overlapped_chunks


def split_large_chunk(
    chunk: Chunk, file_path: str, max_size_kb: float | None = None
) -> List[Chunk]:
    if max_size_kb is None:
        max_size_kb = MAX_CHUNK_SIZE_KB

    content = chunk.content
    if chunk.size_kb <= max_size_kb:
        return [chunk]

    paragraphs = content.split("\n\n")
    if len(paragraphs) == 1:
        paragraphs = content.split("\n")

    sub_chunks = []
    current_content = []
    current_size = 0

    for para in paragraphs:
        para_size = len(para.encode("utf-8")) / 1024

        if current_content and (current_size + para_size) > max_size_kb:
            chunk_content = (
                "\n\n".join(current_content)
                if "\n\n" in content
                else "\n".join(current_content)
            )
            if chunk_content.strip():
                sub_chunks.append(
                    Chunk(
                        content=chunk_content,
                        file_path=file_path,
                    )
                )
            current_content = [para]
            current_size = para_size
        else:
            current_content.append(para)
            current_size += para_size

    if current_content:
        chunk_content = (
            "\n\n".join(current_content)
            if "\n\n" in content
            else "\n".join(current_content)
        )
        if chunk_content.strip():
            sub_chunks.append(
                Chunk(
                    content=chunk_content,
                    file_path=file_path,
                )
            )

    return sub_chunks if sub_chunks else [chunk]


def chunk_file(
    file_path: str,
    content: str,
    size_kb: float,
    apply_overlap: bool = True,
    overlap_percent: float | None = None,
    max_chunk_size_kb: float | None = None,
) -> List[Chunk]:
    if overlap_percent is None:
        overlap_percent = OVERLAP_PERCENT
    if max_chunk_size_kb is None:
        max_chunk_size_kb = MAX_CHUNK_SIZE_KB

    category = get_file_category(size_kb)
    file_ext = Path(file_path).suffix.lower()

    if category == "tiny":
        return [
            Chunk(
                content=content,
                file_path=file_path,
            )
        ]

    if category == "small":
        header_count = len(re.findall(HEADER_PATTERN, content, re.MULTILINE))

        if header_count >= MIN_HEADERS_FOR_SPLIT and file_ext in MARKDOWN_EXTENSIONS:
            chunks = split_by_headers(content, file_path)
            if len(chunks) > 1:
                if apply_overlap:
                    chunks = add_overlap(chunks, overlap_percent=overlap_percent)
                return chunks

        if header_count < MIN_HEADERS_FOR_SPLIT or size_kb < max_chunk_size_kb:
            return [
                Chunk(
                    content=content,
                    file_path=file_path,
                )
            ]

    if category in ["medium", "large", "very_large"]:
        if file_ext in MARKDOWN_EXTENSIONS:
            chunks = split_by_headers(content, file_path)
            if apply_overlap and chunks:
                chunks = add_overlap(chunks, overlap_percent=overlap_percent)

            final_chunks = []
            for chunk in chunks if chunks else []:
                if chunk.size_kb > max_chunk_size_kb:
                    sub_chunks = split_large_chunk(
                        chunk, file_path, max_size_kb=max_chunk_size_kb
                    )
                    final_chunks.extend(sub_chunks)
                else:
                    final_chunks.append(chunk)

            return (
                final_chunks
                if final_chunks
                else [
                    Chunk(
                        content=content,
                        file_path=file_path,
                    )
                ]
            )

        else:
            return [
                Chunk(
                    content=content,
                    file_path=file_path,
                )
            ]

    return [
        Chunk(
            content=content,
            file_path=file_path,
        )
    ]


def process_files(file_paths: List[str]) -> Dict[str, List[Chunk]]:
    results = {}

    for file_path in file_paths:
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()

            size_bytes = Path(file_path).stat().st_size
            size_kb = size_bytes / 1024

            results[file_path] = chunk_file(file_path, content, size_kb)

        except Exception as e:
            print(f"Error processing {file_path}: {e}")

    return results


def get_chunking_statistics(chunks_by_file: Dict[str, List[Chunk]]) -> Dict[str, Any]:
    total_files = len(chunks_by_file)

    all_chunks = [chunk for chunks in chunks_by_file.values() for chunk in chunks]
    total_chunks = len(all_chunks)

    if total_chunks == 0:
        return {
            "total_files": 0,
            "total_chunks": 0,
            "avg_chunks_per_file": 0,
        }

    chunk_sizes = [chunk.size_kb for chunk in all_chunks]
    total_size_kb = sum(chunk_sizes)

    mime_types = {}
    for chunk in all_chunks:
        mime_types[chunk.mime_type] = mime_types.get(chunk.mime_type, 0) + 1

    content_lengths = [len(chunk.content) for chunk in all_chunks]

    file_extensions = {}
    for chunk in all_chunks:
        ext = Path(chunk.file_name).suffix.lower() or "no_extension"
        file_extensions[ext] = file_extensions.get(ext, 0) + 1

    chunks_per_file = [len(chunks) for chunks in chunks_by_file.values()]

    size_categories = {"tiny": 0, "small": 0, "medium": 0, "large": 0, "very_large": 0}
    for size_kb in chunk_sizes:
        category = get_file_category(size_kb)
        size_categories[category] += 1

    return {
        "total_files": total_files,
        "total_chunks": total_chunks,
        "avg_chunks_per_file": round(total_chunks / total_files, 2),
        "size_stats": {
            "total_size_kb": round(total_size_kb, 2),
            "total_size_mb": round(total_size_kb / 1024, 2),
            "avg_size_kb": round(sum(chunk_sizes) / len(chunk_sizes), 2),
            "min_size_kb": round(min(chunk_sizes), 2),
            "max_size_kb": round(max(chunk_sizes), 2),
            "median_size_kb": round(sorted(chunk_sizes)[len(chunk_sizes) // 2], 2),
        },
        "size_categories": size_categories,
        "mime_types": dict(
            sorted(mime_types.items(), key=lambda x: x[1], reverse=True)
        ),
        "file_extensions": dict(
            sorted(file_extensions.items(), key=lambda x: x[1], reverse=True)
        ),
        "content_stats": {
            "avg_content_length": round(sum(content_lengths) / len(content_lengths), 2),
            "min_content_length": min(content_lengths),
            "max_content_length": max(content_lengths),
            "total_characters": sum(content_lengths),
        },
        "chunks_per_file_stats": {
            "min": min(chunks_per_file),
            "max": max(chunks_per_file),
            "median": sorted(chunks_per_file)[len(chunks_per_file) // 2],
        },
    }


def print_chunking_report(chunks_by_file: Dict[str, List[Chunk]]) -> None:
    stats = get_chunking_statistics(chunks_by_file)

    print("\n" + "=" * 90)
    print("COMPREHENSIVE CHUNKING REPORT")
    print("=" * 90)

    # Basic Overview
    print("\n📊 OVERVIEW")
    print("-" * 90)
    print(f"Total files processed: {stats['total_files']:,}")
    print(f"Total chunks created: {stats['total_chunks']:,}")
    print(f"Average chunks per file: {stats['avg_chunks_per_file']:.2f}")

    print("\n📏 SIZE STATISTICS (from Chunk.size_kb)")
    print("-" * 90)
    size_stats = stats["size_stats"]
    print(
        f"Total size: {size_stats['total_size_kb']:,.2f} KB ({size_stats['total_size_mb']:.2f} MB)"
    )
    print(f"Average chunk size: {size_stats['avg_size_kb']:.2f} KB")
    print(
        f"Size range: {size_stats['min_size_kb']:.2f} KB - {size_stats['max_size_kb']:.2f} KB"
    )
    print(f"Median size: {size_stats['median_size_kb']:.2f} KB")

    print("\n📦 SIZE CATEGORIES")
    print("-" * 90)
    for category, count in stats["size_categories"].items():
        percentage = (
            (count / stats["total_chunks"] * 100) if stats["total_chunks"] > 0 else 0
        )
        print(f"{category.ljust(12)}: {count:,} chunks ({percentage:.1f}%)")

    # MIME Type Distribution (from mime_type property)
    print("\n🗂️  MIME TYPE DISTRIBUTION (from Chunk.mime_type)")
    print("-" * 90)
    for mime_type, count in list(stats["mime_types"].items())[:10]:
        percentage = (
            (count / stats["total_chunks"] * 100) if stats["total_chunks"] > 0 else 0
        )
        print(f"{mime_type.ljust(40)}: {count:,} chunks ({percentage:.1f}%)")

    # File Extension Distribution (from file_name property)
    print("\n📄 FILE EXTENSION DISTRIBUTION (from Chunk.file_name)")
    print("-" * 90)
    for ext, count in list(stats["file_extensions"].items())[:10]:
        percentage = (
            (count / stats["total_chunks"] * 100) if stats["total_chunks"] > 0 else 0
        )
        print(f"{ext.ljust(20)}: {count:,} chunks ({percentage:.1f}%)")

    # Content Statistics (from content property)
    print("\n📝 CONTENT STATISTICS (from Chunk.content)")
    print("-" * 90)
    content_stats = stats["content_stats"]
    print(f"Total characters: {content_stats['total_characters']:,}")
    print(f"Average content length: {content_stats['avg_content_length']:,.0f} chars")
    print(
        f"Content length range: {content_stats['min_content_length']:,} - {content_stats['max_content_length']:,} chars"
    )

    # Chunks per File Distribution
    print("\n🔢 CHUNKS PER FILE DISTRIBUTION")
    print("-" * 90)
    cpf_stats = stats["chunks_per_file_stats"]
    print(f"Min chunks per file: {cpf_stats['min']}")
    print(f"Max chunks per file: {cpf_stats['max']}")
    print(f"Median chunks per file: {cpf_stats['median']}")

    # Sample chunks (showing Chunk properties)
    print("\n" + "=" * 90)
    print("SAMPLE CHUNKS (First 3 files with chunk details)")
    print("=" * 90)

    for i, (file_path, chunks) in enumerate(list(chunks_by_file.items())[:3]):
        file_name = Path(file_path).name
        print(f"\n📄 File {i + 1}: {file_name}")
        print(f"   Path: {file_path}")
        print(f"   Total chunks: {len(chunks)}")
        print("-" * 90)

        for j, chunk in enumerate(chunks[:2]):  # Show first 2 chunks per file
            preview = chunk.content[:80].replace("\n", " ")
            print(f"   Chunk {j + 1}:")
            print(f"     ID: {chunk.id}")
            print(f"     Size: {chunk.size_kb} KB")
            print(f"     MIME: {chunk.mime_type}")
            print(f"     Preview: {preview}...")
            print()


if __name__ == "__main__":
    from data_explorer import get_files_by_extension

    print("=" * 80)
    print("INTELLIGENT FILE CHUNKING FOR RAG")
    print("=" * 80)

    # Get all supported file types
    data_dir = "data"

    print("\nCollecting files...")
    all_files = []

    # Supported extensions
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

    for ext in extensions:
        try:
            files = get_files_by_extension(data_dir, ext)
            all_files.extend(files)
            print(f"  {ext}: {len(files)} files")
        except Exception as e:
            print(f"  {ext}: Error - {e}")

    print(f"\nTotal files to process: {len(all_files)}")

    print("\nChunking files...")
    chunks_by_file = process_files(all_files)

    print_chunking_report(chunks_by_file)
