import {
  CharacterTextSplitter,
  RecursiveCharacterTextSplitter,
} from "@langchain/textsplitters";
import { SplitterType } from "./document-types";

export interface TextSplitterStrategy {
  split(text: string): Promise<string[]>;
}

export class RecursiveSplitterStrategy implements TextSplitterStrategy {
  private splitter: RecursiveCharacterTextSplitter;

  constructor(chunkSize: number, overlap: number) {
    this.splitter = new RecursiveCharacterTextSplitter({
      chunkSize,
      chunkOverlap: overlap,
    });
  }

  async split(text: string): Promise<string[]> {
    return await this.splitter.splitText(text);
  }
}

export class LengthBasedSplitterStrategy implements TextSplitterStrategy {
  private splitter: CharacterTextSplitter;

  constructor(chunkSize: number, overlap: number) {
    this.splitter = new CharacterTextSplitter({
      chunkSize,
      chunkOverlap: overlap,
    });
  }

  async split(text: string): Promise<string[]> {
    return await this.splitter.splitText(text);
  }
}

export class TextStructureBasedSplitterStrategy
  implements TextSplitterStrategy
{
  private splitter: RecursiveCharacterTextSplitter;

  constructor(chunkSize: number, overlap: number) {
    this.splitter = new RecursiveCharacterTextSplitter({
      chunkSize,
      chunkOverlap: overlap,
      separators: ["|", "##", ">", "-"],
    });
  }

  async split(text: string): Promise<string[]> {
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

  async split(text: string): Promise<string[]> {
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
      case SplitterType.recursiveSplitter:
        return new RecursiveSplitterStrategy(chunkSize, overlap);
      case SplitterType.semantics:
        return new SemanticsSplitterStrategy(chunkSize, overlap);
      case SplitterType.lengthBased:
        return new LengthBasedSplitterStrategy(chunkSize, overlap);
      case SplitterType.textStructureBased:
        return new TextStructureBasedSplitterStrategy(chunkSize, overlap);
      default:
        throw new Error(`Unknown splitter type: ${type}`);
    }
  }
}
