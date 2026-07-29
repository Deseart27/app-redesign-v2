/** A parsed upload: header row + data rows, all trimmed of blank lines. */
export interface ParsedCsv {
	fileName: string;
	headers: string[];
	rows: string[][];
}

/**
 * Minimal RFC-4180-ish parser: quoted fields, escaped quotes ("" → "),
 * CRLF/LF line ends. Blank lines are dropped.
 */
export function parseCsv(text: string): { headers: string[]; rows: string[][] } {
	const records: string[][] = [];
	let field = '';
	let record: string[] = [];
	let inQuotes = false;

	const endField = () => {
		record.push(field);
		field = '';
	};
	const endRecord = () => {
		endField();
		if (record.some((value) => value.trim() !== '')) records.push(record);
		record = [];
	};

	for (let i = 0; i < text.length; i++) {
		const char = text[i];
		if (inQuotes) {
			if (char === '"') {
				if (text[i + 1] === '"') {
					field += '"';
					i++;
				} else {
					inQuotes = false;
				}
			} else {
				field += char;
			}
		} else if (char === '"') {
			inQuotes = true;
		} else if (char === ',') {
			endField();
		} else if (char === '\n' || char === '\r') {
			if (char === '\r' && text[i + 1] === '\n') i++;
			endRecord();
		} else {
			field += char;
		}
	}
	if (field !== '' || record.length > 0) endRecord();

	const [headers = [], ...rows] = records;
	return { headers: headers.map((header) => header.trim()), rows };
}

/** Index of the first header matching any pattern (in pattern priority order). */
export function guessColumn(headers: string[], patterns: RegExp[]): number | null {
	for (const pattern of patterns) {
		const index = headers.findIndex((header) => pattern.test(header));
		if (index !== -1) return index;
	}
	return null;
}
