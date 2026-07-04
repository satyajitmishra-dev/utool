const DRAFT_PREFIX = "utool_ai_draft_";

/**
 * Saves the active draft for a tool to localStorage
 */
export function saveToolDraft(toolId: string, inputs: Record<string, any>): void {
  try {
    localStorage.setItem(`${DRAFT_PREFIX}${toolId}`, JSON.stringify({
      inputs,
      savedAt: Date.now()
    }));
  } catch (err) {
    console.error("Failed to save draft:", err);
  }
}

/**
 * Retrieves the saved draft for a tool
 */
export function getToolDraft(toolId: string): Record<string, any> | null {
  try {
    const raw = localStorage.getItem(`${DRAFT_PREFIX}${toolId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed.inputs || null;
  } catch (err) {
    return null;
  }
}

/**
 * Clears the saved draft for a tool
 */
export function clearToolDraft(toolId: string): void {
  try {
    localStorage.removeItem(`${DRAFT_PREFIX}${toolId}`);
  } catch (err) {
    console.error("Failed to clear draft:", err);
  }
}
