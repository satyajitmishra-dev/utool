// src/lib/developer/formatter.ts

// --- HTML Beautifier & Minifier ---
export function formatHTML(html: string, options: { mode: "pretty" | "minify"; indentSize?: number }): string {
  if (options.mode === "minify") {
    return html
      .replace(/<!--[\s\S]*?-->/g, "") // remove comments
      .replace(/>\s+</g, "><")         // collapse spacing between tags
      .replace(/\s+/g, " ")            // collapse whitespace
      .trim();
  }

  // Visual indentation beautifier
  const indentSize = options.indentSize || 2;
  const pad = (depth: number) => " ".repeat(depth * indentSize);
  
  // Clean spacing
  let clean = html
    .replace(/>\s+</g, "><")
    .replace(/\s+/g, " ")
    .trim();
    
  let result = "";
  let depth = 0;
  let i = 0;
  
  while (i < clean.length) {
    if (clean[i] === "<") {
      // Find matching tag closure
      const nextClose = clean.indexOf(">", i);
      if (nextClose === -1) {
        result += clean.substring(i);
        break;
      }
      
      const tagContent = clean.substring(i, nextClose + 1);
      const isClosing = tagContent.startsWith("</");
      const isSelfClosing = tagContent.endsWith("/>") || tagContent.startsWith("<!") || tagContent.startsWith("<?") || 
                            /^(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)/i.test(tagContent.substring(1).split(/[ >]/)[0]);

      if (isClosing) {
        depth = Math.max(0, depth - 1);
      }
      
      if (result.length > 0 && result[result.length - 1] === "\n") {
        result += pad(depth);
      } else if (result.length > 0) {
        result += "\n" + pad(depth);
      }
      
      result += tagContent;
      i = nextClose + 1;
      
      if (!isClosing && !isSelfClosing) {
        depth++;
      }
    } else {
      // Text node
      const nextOpen = clean.indexOf("<", i);
      const text = nextOpen === -1 ? clean.substring(i) : clean.substring(i, nextOpen);
      const trimmedText = text.trim();
      
      if (trimmedText) {
        if (result.length > 0 && result[result.length - 1] === "\n") {
          result += pad(depth);
        } else if (result.length > 0 && result[result.length - 1] === ">") {
          result += "\n" + pad(depth);
        }
        result += trimmedText;
      }
      i = nextOpen === -1 ? clean.length : nextOpen;
    }
  }
  
  return result;
}

// --- JavaScript Beautifier & Minifier ---
export function formatJS(code: string, options: { mode: "pretty" | "minify"; indentSize?: number }): string {
  if (options.mode === "minify") {
    // Basic JS minifier (strips comments, redundant spacing)
    return code
      .replace(/\/\*[\s\S]*?\*\/|([^\\:]|^)\/\/.*$/gm, "$1") // Strip comments
      .replace(/\s+/g, " ")                                  // Collapse spacing
      .replace(/\s*([\{\}\(\)=\+\-\*\/,;])\s*/g, "$1")      // Strip spaces around operators
      .trim();
  }

  const indentSize = options.indentSize || 2;
  const pad = (depth: number) => " ".repeat(depth * indentSize);
  
  // Basic brace formatter
  let formatted = "";
  let depth = 0;
  let inString: string | null = null;
  let escaped = false;
  
  const tokens = code
    .replace(/\/\*[\s\S]*?\*\/|([^\\:]|^)\/\/.*$/gm, "$1") // strip comments
    .replace(/\s+/g, " ")
    .trim();

  for (let i = 0; i < tokens.length; i++) {
    const char = tokens[i];
    
    if (escaped) {
      formatted += char;
      escaped = false;
      continue;
    }
    
    if (char === "\\") {
      formatted += char;
      escaped = true;
      continue;
    }
    
    if ((char === "'" || char === '"' || char === "`") && !escaped) {
      if (inString === char) {
        inString = null;
      } else if (!inString) {
        inString = char;
      }
      formatted += char;
      continue;
    }
    
    if (inString) {
      formatted += char;
      continue;
    }

    if (char === "{") {
      depth++;
      formatted += " {\n" + pad(depth);
    } else if (char === "}") {
      depth = Math.max(0, depth - 1);
      formatted = formatted.trimEnd();
      formatted += "\n" + pad(depth) + "}\n" + pad(depth);
    } else if (char === ";") {
      formatted += ";\n" + pad(depth);
    } else {
      formatted += char;
    }
  }

  // Clean double-newlines
  return formatted
    .split("\n")
    .map(line => line.trimEnd())
    .filter((line, index, arr) => !(line === "" && arr[index - 1] === ""))
    .join("\n")
    .trim();
}

// --- SQL Beautifier & Minifier ---
export function formatSQL(
  sql: string,
  options: { mode: "pretty" | "minify"; dialect: string; uppercaseKeywords: boolean; indentSize?: number }
): string {
  const cleaned = sql.replace(/\/\*[\s\S]*?\*\/|([^\\:]|^)\-\-.*$/gm, "$1").replace(/\s+/g, " ").trim();
  
  if (options.mode === "minify") {
    return cleaned;
  }

  const indentSize = options.indentSize || 2;
  const pad = (depth: number) => " ".repeat(depth * indentSize);

  // List of major SQL keywords to uppercase/format and break lines on
  const keywords = new Set([
    "SELECT", "FROM", "WHERE", "JOIN", "LEFT", "RIGHT", "INNER", "OUTER", "CROSS", 
    "ON", "GROUP BY", "ORDER BY", "HAVING", "LIMIT", "OFFSET", "UNION", "VALUES", 
    "INSERT INTO", "UPDATE", "DELETE FROM", "SET", "CREATE TABLE", "ALTER TABLE",
    "DROP TABLE", "INDEX", "AND", "OR", "IN", "AS", "INTO"
  ]);

  const lineBreakers = new Set([
    "SELECT", "FROM", "WHERE", "JOIN", "LEFT", "RIGHT", "INNER", "GROUP BY", "ORDER BY", "HAVING",
    "LIMIT", "UNION", "SET", "VALUES"
  ]);

  const rawTokens = cleaned.split(/(\s+|\b|\(|\)|,)/);
  const formattedTokens: string[] = [];
  let depth = 0;

  for (let i = 0; i < rawTokens.length; i++) {
    const rawToken = rawTokens[i];
    if (!rawToken || rawToken.trim() === "") continue;

    const upperToken = rawToken.toUpperCase();
    
    if (keywords.has(upperToken)) {
      const displayToken = options.uppercaseKeywords ? upperToken : rawToken.toLowerCase();
      
      if (lineBreakers.has(upperToken)) {
        if (formattedTokens.length > 0) {
          formattedTokens.push("\n" + pad(depth));
        }
        formattedTokens.push(displayToken + " ");
      } else {
        formattedTokens.push(displayToken + " ");
      }
    } else if (rawToken === "(") {
      depth++;
      formattedTokens.push("(\n" + pad(depth));
    } else if (rawToken === ")") {
      depth = Math.max(0, depth - 1);
      formattedTokens.push("\n" + pad(depth) + ")");
    } else if (rawToken === ",") {
      formattedTokens.push(",\n" + pad(depth));
    } else {
      formattedTokens.push(rawToken + " ");
    }
  }

  // Adjust clean-up replacements
  return formattedTokens
    .join("")
    .replace(/\s+\n/g, "\n")
    .replace(/\n\s+\n/g, "\n")
    .replace(/,\s*\n/g, ",\n")
    .trim();
}
