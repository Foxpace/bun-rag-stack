import {
  CharacterTextSplitter,
  RecursiveCharacterTextSplitter,
} from "@langchain/textsplitters";
import { SplitterType } from "./document-types";

export interface TextSplitterStrategy {
  split(text: string, filename?: string): Promise<string[]>;
}

// Supported language types for code splitting
export type LanguageType =
  | "html"
  | "cpp"
  | "go"
  | "java"
  | "js"
  | "php"
  | "proto"
  | "python"
  | "rst"
  | "ruby"
  | "rust"
  | "scala"
  | "swift"
  | "markdown"
  | "latex"
  | "sol";

// File extension to language mapping
const EXTENSION_TO_LANGUAGE: Record<string, LanguageType> = {
  ".js": "js",
  ".jsx": "js",
  ".ts": "js",
  ".tsx": "js",
  ".mjs": "js",
  ".cjs": "js",
  ".py": "python",
  ".pyw": "python",
  ".html": "html",
  ".htm": "html",
  ".xml": "html",
  ".md": "markdown",
  ".mdx": "markdown",
  ".markdown": "markdown",
  ".tex": "latex",
  ".latex": "latex",
  ".java": "java",
  ".go": "go",
  ".c": "cpp",
  ".cpp": "cpp",
  ".cc": "cpp",
  ".cxx": "cpp",
  ".h": "cpp",
  ".hpp": "cpp",
  ".hxx": "cpp",
  ".php": "php",
  ".rb": "ruby",
  ".rs": "rust",
  ".scala": "scala",
  ".swift": "swift",
  ".sol": "sol",
  ".proto": "proto",
  ".rst": "rst",
};

export class SmartSplitterStrategy implements TextSplitterStrategy {
  constructor(private chunkSize: number, private overlap: number) {}

  private detectLanguage(filename?: string): LanguageType | null {
    if (!filename) return null;

    const ext = filename.substring(filename.lastIndexOf(".")).toLowerCase();
    return EXTENSION_TO_LANGUAGE[ext] || null;
  }

  async split(text: string, filename?: string): Promise<string[]> {
    const language = this.detectLanguage(filename);

    if (language) {
      console.log(
        `[SmartSplitter] Detected language: ${language} for file: ${filename}`
      );
      const splitter = RecursiveCharacterTextSplitter.fromLanguage(language, {
        chunkSize: this.chunkSize,
        chunkOverlap: this.overlap,
      });
      return await splitter.splitText(text);
    }

    console.log(
      `[SmartSplitter] Using default recursive splitter for file: ${filename}`
    );
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: this.chunkSize,
      chunkOverlap: this.overlap,
    });
    return await splitter.splitText(text);
  }
}

export class RecursiveSplitterStrategy implements TextSplitterStrategy {
  private splitter: RecursiveCharacterTextSplitter;

  constructor(chunkSize: number, overlap: number) {
    this.splitter = new RecursiveCharacterTextSplitter({
      chunkSize,
      chunkOverlap: overlap,
    });
  }

  async split(text: string, _filename?: string): Promise<string[]> {
    return await this.splitter.splitText(text);
  }
}

export class LengthBasedSplitterStrategy implements TextSplitterStrategy {
  private splitter: CharacterTextSplitter;

  constructor(chunkSize: number, overlap: number) {
    this.splitter = new CharacterTextSplitter({
      chunkSize,
      chunkOverlap: overlap,
      separator: ".",
    });
  }

  async split(text: string, _filename?: string): Promise<string[]> {
    return await this.splitter.splitText(text);
  }
}

export class SemanticsSplitterStrategy implements TextSplitterStrategy {
  private splitter: RecursiveCharacterTextSplitter;

  constructor(chunkSize: number, overlap: number) {
    this.splitter = new RecursiveCharacterTextSplitter({
      chunkSize,
      chunkOverlap: overlap,
      separators: ["\n\n", "\n", ". ", " ", ""],
    });
  }

  async split(text: string, _filename?: string): Promise<string[]> {
    return await this.splitter.splitText(text);
  }
}

export class TextSplitterFactory {
  static createSplitter(
    type: SplitterType,
    chunkSize: number,
    overlap: number
  ): TextSplitterStrategy {
    switch (type) {
      case SplitterType.smart:
        return new SmartSplitterStrategy(chunkSize, overlap);
      case SplitterType.recursiveSplitter:
        return new RecursiveSplitterStrategy(chunkSize, overlap);
      case SplitterType.semantics:
        return new SemanticsSplitterStrategy(chunkSize, overlap);
      case SplitterType.lengthBased:
        return new LengthBasedSplitterStrategy(chunkSize, overlap);
      default:
        throw new Error(`Unknown splitter type: ${type}`);
    }
  }
}
