import { InternalServerErrorException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

export interface LibraryExample {
  en: string;
  es: string;
  ipa: string;
  note?: string;
}

export type LibraryBlock =
  | { kind: 'concept'; title?: string; text: string }
  | { kind: 'rule'; title?: string; formula: string; detail?: string }
  | { kind: 'table'; title?: string; headers: string[]; rows: string[][] }
  | { kind: 'examples'; title?: string; items: LibraryExample[] }
  | { kind: 'list'; title?: string; items: string[] }
  | { kind: 'tip'; text: string }
  | { kind: 'mistake'; wrong: string; right: string; note: string };

export interface LibraryContent {
  intro: string;
  blocks: LibraryBlock[];
}

export function summarizeLibraryContent(content: LibraryContent): string {
  const lines: string[] = [content.intro];

  for (const block of content.blocks) {
    if ('title' in block && block.title) {
      lines.push(`### ${block.title}`);
    }

    switch (block.kind) {
      case 'concept':
        lines.push(block.text);
        break;
      case 'rule':
        lines.push(`Regla: ${block.formula}`);
        if (block.detail) {
          lines.push(block.detail);
        }
        break;
      case 'table':
        lines.push(block.headers.join(' | '));
        block.rows.forEach((row) => lines.push(row.join(' | ')));
        break;
      case 'examples':
        block.items.forEach((item) =>
          lines.push(`${item.en} (${item.es}) [${item.ipa}]${item.note ? ` — ${item.note}` : ''}`),
        );
        break;
      case 'list':
        block.items.forEach((item) => lines.push(`- ${item}`));
        break;
      case 'tip':
        lines.push(`Consejo: ${block.text}`);
        break;
      case 'mistake':
        lines.push(`Incorrecto: ${block.wrong} | Correcto: ${block.right} | ${block.note}`);
        break;
    }
  }

  return lines.join('\n').slice(0, 4000);
}

export function readLibraryContent(value: Prisma.JsonValue): LibraryContent {
  const content = asRecord(value);

  if (!content || typeof content.intro !== 'string' || !Array.isArray(content.blocks)) {
    throw new InternalServerErrorException('El contenido del tema no es válido.');
  }

  return {
    intro: content.intro,
    blocks: content.blocks.map((block, index) =>
      readBlock(block, `Bloque ${index + 1}`),
    ),
  };
}

function readBlock(value: unknown, label: string): LibraryBlock {
  const block = asRecord(value);

  if (!block || typeof block.kind !== 'string') {
    throw new InternalServerErrorException(`${label} del tema no es válido.`);
  }

  switch (block.kind) {
    case 'concept': {
      const text = readText(block.text, `${label}: texto`);
      return {
        kind: 'concept',
        text,
        ...readOptionalTitle(block.title),
      };
    }
    case 'rule': {
      const formula = readText(block.formula, `${label}: fórmula`);
      const detail = readOptionalText(block.detail, `${label}: detalle`);
      return {
        kind: 'rule',
        formula,
        ...readOptionalTitle(block.title),
        ...(detail ? { detail } : {}),
      };
    }
    case 'table': {
      if (!Array.isArray(block.headers) || !Array.isArray(block.rows)) {
        throw new InternalServerErrorException(`${label} del tema no es válido.`);
      }

      const headers = block.headers.map((header, index) =>
        readText(header, `${label}: encabezado ${index + 1}`),
      );
      const rows = block.rows.map((row, rowIndex) => {
        if (!Array.isArray(row) || row.length !== headers.length) {
          throw new InternalServerErrorException(
            `${label}: la fila ${rowIndex + 1} no coincide con las columnas.`,
          );
        }

        return row.map((cell, cellIndex) =>
          readText(cell, `${label}: celda ${rowIndex + 1}.${cellIndex + 1}`),
        );
      });

      if (headers.length < 2 || rows.length === 0) {
        throw new InternalServerErrorException(`${label} del tema no es válido.`);
      }

      return {
        kind: 'table',
        headers,
        rows,
        ...readOptionalTitle(block.title),
      };
    }
    case 'examples': {
      if (!Array.isArray(block.items) || block.items.length === 0) {
        throw new InternalServerErrorException(`${label} del tema no es válido.`);
      }

      const items = block.items.map((item, index) => {
        const example = asRecord(item);

        if (!example) {
          throw new InternalServerErrorException(
            `${label}: el ejemplo ${index + 1} no es válido.`,
          );
        }

        const note = readOptionalText(example.note, `${label}: nota`);

        return {
          en: readText(example.en, `${label}: ejemplo en inglés`),
          es: readText(example.es, `${label}: traducción`),
          ipa: readText(example.ipa, `${label}: IPA`),
          ...(note ? { note } : {}),
        };
      });

      return {
        kind: 'examples',
        items,
        ...readOptionalTitle(block.title),
      };
    }
    case 'list': {
      if (!Array.isArray(block.items) || block.items.length === 0) {
        throw new InternalServerErrorException(`${label} del tema no es válido.`);
      }

      return {
        kind: 'list',
        items: block.items.map((item, index) =>
          readText(item, `${label}: elemento ${index + 1}`),
        ),
        ...readOptionalTitle(block.title),
      };
    }
    case 'tip':
      return { kind: 'tip', text: readText(block.text, `${label}: consejo`) };
    case 'mistake':
      return {
        kind: 'mistake',
        wrong: readText(block.wrong, `${label}: frase incorrecta`),
        right: readText(block.right, `${label}: frase correcta`),
        note: readText(block.note, `${label}: explicación`),
      };
    default:
      throw new InternalServerErrorException(`${label} del tema no es válido.`);
  }
}

function readText(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new InternalServerErrorException(`El campo ${label} del tema no es válido.`);
  }

  return value;
}

function readOptionalText(value: unknown, label: string): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return readText(value, label);
}

function readOptionalTitle(value: unknown): { title?: string } {
  const title = readOptionalText(value, 'título');
  return title ? { title } : {};
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}
