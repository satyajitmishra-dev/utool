// src/lib/developer/engine.ts

import { getDeveloperToolConfig, DeveloperToolConfig } from "./registry";
import {
  validateJSON,
  validateJWT,
  validateCron,
  validateSubnet,
  validateDomain,
  validateIPAddress
} from "./validators";
import { formatHTML, formatJS, formatSQL } from "./formatter";
import { jsonToXml, jsonToYaml } from "./converter";
import { decodeJwt, explainCron, simulateCron } from "./parser";
import { generateJwt, compileCron } from "./generator";
import { hashText } from "./checksum";
import { convertColor, checkContrast, generatePalette, parseColor } from "./color";
import { lookupDns, lookupIp } from "./network";
import { trackToolExecution } from "./analytics";
import { makeError, DeveloperError } from "./errors";

export interface ExecutionResult {
  output: any;
  error?: DeveloperError;
  timeMs: number;
}

export class DeveloperEngine {
  static getToolConfig(slug: string): DeveloperToolConfig {
    return getDeveloperToolConfig(slug);
  }

  // Central Input Validator
  static validateInput(slug: string, input: any, options: Record<string, any> = {}): { isValid: boolean; error?: DeveloperError } {
    if (input === undefined || input === null || (typeof input === "string" && input.trim() === "")) {
      return { isValid: false, error: makeError("Empty input.", "Please provide some input data to execute this tool.") };
    }

    try {
      switch (slug) {
        case "json-validator":
        case "json-to-xml":
        case "json-to-yaml":
          return validateJSON(input);
        case "json-compare":
          if (!input.original || input.original.trim() === "" || !input.modified || input.modified.trim() === "") {
            return { isValid: false, error: makeError("Missing payload.", "Ensure both original and modified payloads contain valid JSON strings.") };
          }
          const vOriginal = validateJSON(input.original);
          if (!vOriginal.isValid) return { isValid: false, error: makeError("Original Payload Error: " + vOriginal.error?.reason, vOriginal.error?.solution || "") };
          const vModified = validateJSON(input.modified);
          if (!vModified.isValid) return { isValid: false, error: makeError("Modified Payload Error: " + vModified.error?.reason, vModified.error?.solution || "") };
          return { isValid: true };
        case "jwt-decoder":
          return validateJWT(input);
        case "jwt-generator":
          return validateJSON(input); // Payload claims builder input must be valid JSON
        case "cron-parser":
          return validateCron(input, options.dialect || "unix");
        case "subnet-calculator":
          return validateSubnet(input);
        case "dns-lookup":
          return validateDomain(input);
        case "ip-lookup":
          return validateIPAddress(input);
        default:
          return { isValid: true };
      }
    } catch (err: any) {
      return {
        isValid: false,
        error: makeError("Validation failure.", err.message || "An unexpected error occurred during input verification.")
      };
    }
  }

  // Central Tool Executor
  static async runTool(
    slug: string,
    input: any,
    options: Record<string, any> = {}
  ): Promise<ExecutionResult> {
    const start = performance.now();
    let output: any = null;
    let error: DeveloperError | undefined = undefined;

    // Validate first
    const validation = this.validateInput(slug, input, options);
    if (!validation.isValid) {
      return {
        output: null,
        error: validation.error,
        timeMs: 0
      };
    }

    try {
      switch (slug) {
        case "base64-image-encoder":
          // Image encoder is handled visually on client load, returns base64
          output = input;
          break;

        case "checksum-calculator":
          output = await hashText(input, options.algorithm || "SHA-256", options.uppercase || false);
          break;

        case "color-picker":
          output = parseColor(input);
          break;

        case "cron-builder":
          output = compileCron(input as any, options.dialect || "unix");
          break;

        case "cron-parser":
          output = {
            description: explainCron(input, options.dialect || "unix"),
            nextExecutions: simulateCron(input, options.dialect || "unix", options.timezone || "UTC")
          };
          break;

        case "dns-lookup":
          output = await lookupDns(input, options.recordType || "A");
          break;

        case "ip-lookup":
          output = await lookupIp(input);
          break;

        case "subnet-calculator":
          // Delegated logic inside Result components or calculated here
          output = input; // Passed as parsed IP/Mask
          break;

        case "html-formatter":
          output = formatHTML(input, {
            mode: options.mode || "pretty",
            indentSize: options.indentSize || 2
          });
          break;

        case "js-beautifier":
          output = formatJS(input, {
            mode: options.mode || "pretty",
            indentSize: options.indentSize || 2
          });
          break;

        case "sql-formatter":
          output = formatSQL(input, {
            mode: options.mode || "pretty",
            dialect: options.dialect || "postgresql",
            uppercaseKeywords: options.uppercaseKeywords !== false,
            indentSize: options.indentSize || 2
          });
          break;

        case "json-validator":
          const parsedJson = JSON.parse(input.trim());
          output = options.autoFormat ? JSON.stringify(parsedJson, null, 2) : input;
          break;

        case "json-to-xml":
          output = jsonToXml(input, {
            rootName: options.rootName || "root",
            pretty: options.pretty !== false,
            indentSize: options.indentSize || 2
          });
          break;

        case "json-to-yaml":
          output = jsonToYaml(input, {
            indentSize: options.indentSize || 2
          });
          break;

        case "json-compare":
          // Object containing original/modified strings compared in Result tab
          output = input;
          break;

        case "jwt-decoder":
          output = decodeJwt(input);
          break;

        case "jwt-generator":
          const claims = JSON.parse(input.trim());
          output = await generateJwt(claims, options.secret || "secret", options.algorithm || "HS256");
          break;

        default:
          throw new Error(`Tool executor not found for: ${slug}`);
      }
    } catch (err: any) {
      error = makeError(
        "Execution failure.",
        err.message || "An unexpected error occurred during execution of the tool pipeline."
      );
    }

    const timeMs = Math.round(performance.now() - start);
    
    // Log performance analytics
    trackToolExecution(slug, timeMs, !error, typeof input === "string" ? input.length : 0);

    return { output, error, timeMs };
  }
}
