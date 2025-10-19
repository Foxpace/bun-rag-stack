import fs, { type Dirent } from "fs";
import { join } from "path";

const localPath = import.meta.dir;
const API_URL = "http://localhost:3000";
const COLLECTION_NAME = "testing";
const CHUNK_SIZE = 2500;
const OVERLAP_PERCENTAGE = 0.1;
const BATCH_SIZE = 25;

interface FileInfo {
  name: string;
  relativePath: string;
  extension: string;
  fullPath: string;
  size: number;
}

function* walk(path: string, basePath: string): IterableIterator<FileInfo> {
  const entries: Dirent[] = fs.readdirSync(path, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.name.startsWith(".")) {
      continue;
    }

    const entryPath: () => string = () => `${path}/${entry.name}`;
    if (entry.isFile()) {
      const fullPath = entryPath();
      const stats = fs.statSync(fullPath);

      if (stats.size < 1000) {
        console.log(`Skipping small file (${stats.size} bytes): ${entry.name}`);
        continue;
      }

      const relativePath = fullPath.replace(`${basePath}/`, "");
      const extension = entry.name.includes(".")
        ? entry.name.substring(entry.name.lastIndexOf("."))
        : "";

      yield {
        name: entry.name,
        relativePath,
        extension,
        fullPath,
        size: stats.size,
      };
    }

    if (entry.isDirectory()) {
      yield* walk(entryPath(), basePath);
    }
  }
}

async function deleteCollection(name: string) {
  console.log(`Deleting collection: ${name}`);
  try {
    const response = await fetch(`${API_URL}/api/collections`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionName: name }),
    });
    if (!response.ok) {
      // If collection doesn't exist, that's fine - we wanted to delete it anyway
      if (response.status === 404) {
        console.log(`Collection '${name}' does not exist\n`);
        return;
      }
      throw new Error(`Failed to delete collection: ${response.statusText}`);
    }
    console.log(`Collection '${name}' deleted successfully\n`);
  } catch (error) {
    console.error("Error deleting collection:", error);
    console.log("Continuing despite the error...\n");
  }
}

async function createCollection(name: string) {
  console.log(`Creating collection: ${name}`);
  try {
    const response = await fetch(`${API_URL}/api/collections`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionName: name }),
    });
    if (!response.ok) {
      throw new Error(`Failed to create collection: ${response.statusText}`);
    }
    console.log(`Collection '${name}' created successfully`);
  } catch (error) {
    console.error("Error creating collection:", error);
    throw error;
  }
}

async function addDocumentsToCollection(
  collection: string,
  documents: string[],
  filenames: string[],
  metadata: Record<string, any>[]
) {
  console.log(
    `Adding ${documents.length} documents to collection '${collection}'`
  );
  try {
    const overlap = Math.floor(CHUNK_SIZE * OVERLAP_PERCENTAGE);

    try {
      const response = await fetch(`${API_URL}/api/document`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collection,
          documents,
          filenames,
          metadata,
          splitterType: "recursiveSplitter",
          chunkSize: CHUNK_SIZE,
          overlap,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Failed to add documents: ${response.statusText} - ${errorText}`
        );
      }

      const result = (await response.json()) as {
        data: { totalDocuments: number };
      };
      console.log(
        `Documents added successfully: ${result.data.totalDocuments} documents created\n`
      );
      return result;
    } catch (fetchError) {
      console.error("Error during fetch to add documents:", fetchError);
      throw fetchError;
    }
  } catch (error) {
    console.error("Error adding documents:", error);
    throw error;
  }
}

async function processMarkdownFiles(files: FileInfo[]) {
  const mdFiles = files.filter(
    (f) => f.extension === ".md" || f.extension === ".mdx"
  );
  console.log(`Found ${mdFiles.length} markdown files to process\n`);

  if (mdFiles.length === 0) {
    console.log("No markdown files found");
    return;
  }

  for (let i = 0; i < mdFiles.length; i += BATCH_SIZE) {
    const batch = mdFiles.slice(i, i + BATCH_SIZE);
    const documents: string[] = [];
    const filenames: string[] = [];
    const metadata: Record<string, any>[] = [];

    for (const file of batch) {
      try {
        const content = fs.readFileSync(file.fullPath, "utf-8");
        documents.push(content);
        filenames.push(file.name);
        metadata.push({
          source: file.relativePath,
          filename: file.name,
          extension: file.extension,
        });
      } catch (error) {
        console.error(`Error reading file ${file.relativePath}:`, error);
      }
    }

    if (documents.length > 0) {
      await addDocumentsToCollection(
        COLLECTION_NAME,
        documents,
        filenames,
        metadata
      );
      console.log(
        `Processed batch ${Math.floor(i / BATCH_SIZE) + 1} of ${Math.ceil(
          mdFiles.length / BATCH_SIZE
        )}`
      );
    }
  }
}

async function main() {
  try {
    console.log("🚀 Starting preprocessing pipeline...\n");

    // Step 1: Delete existing collection if it exists
    await deleteCollection(COLLECTION_NAME);

    // Step 2: Create testing collection
    await createCollection(COLLECTION_NAME);

    // Step 3: Walk directory and collect files
    const dataDir = join(localPath, "data");
    console.log(`📂 Walking directory: ${dataDir}\n`);
    const files: FileInfo[] = Array.from(walk(dataDir, dataDir));
    console.log(`📊 Found ${files.length} total files\n`);

    // Step 4: Process markdown files
    await processMarkdownFiles(files);

    console.log("Preprocessing completed successfully!");
  } catch (error) {
    console.error("Preprocessing failed:", error);
    process.exit(1);
  }
}

main();
